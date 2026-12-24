import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowRight } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import useAuth from '../hooks/useAuth'
import { useReloadWhenOnline } from '../hooks/useConnection'
import { SIGN_IN_REASON } from '../data/bookingHelp'
import { getServiceBySlug, servicesData } from '../data/servicesData'
import {
    createPaymentOrder,
    loadRazorpaySdk,
    openRazorpayCheckout,
    recordPaymentFailure,
    verifyPayment,
} from '../services/payment'
import { trackEvent } from '../utils/analytics'
import { CheckoutMessage, CheckoutWait, PENDING_MESSAGE } from '../components/support/CheckoutStatus'
import { BookingSteps, SessionUnknown, SessionWait, SignInStep } from '../components/support/BookingSignIn'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import TextLink from '../components/controls/TextLink'
import { Input, Select, Textarea } from '../components/controls/Field'
import '../styles/checkout.css'
import { clearDraft, detailsFor, emptyDetails, saveDraft } from '../lib/bookingDraft'
import { finishCheckout, openCheckoutOrder } from '../lib/checkoutKey'

const SEO = staticSeo('/booknow')

const HEAD = {
    rail: ['Booking', 'Razorpay checkout'],
    title: 'Book a service',
    lede: 'Sign in, share your requirements, and continue to secure hosted checkout.',
}

const getMinBookDate = () => {
    const date = new Date()
    date.setDate(date.getDate() + 2)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const STILL_HERE = 'What you typed is still here.'

function BookNow() {
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const {
        user, isAuthDialogOpen, isLoading, openAuthDialog, refreshSession, sessionResolved, sessionUnknown, signOut,
    } = useAuth({ requireSession: true })
    const requestedService = params.get('service')
    const selectedService = getServiceBySlug(requestedService) || servicesData[0]
    const minDate = useMemo(getMinBookDate, [])
    const [serviceSlug, setServiceSlug] = useState(selectedService.slug)
    const [details, setDetails] = useState(() => (user ? detailsFor(user, emptyDetails(minDate)) : emptyDetails(minDate)))
    // Whoever is signed in now owns what is typed; set before the form is drawn.
    if (user?.email && details.owner !== user.email) setDetails(detailsFor(user, details))
    const [stage, setStage] = useState('') // '' | starting | paying | confirming
    const isSubmitting = stage !== ''
    const startRef = useRef(null)
    const busyRef = useRef(false)
    const [paymentMessage, setPaymentMessage] = useState('')
    const [notice, setNotice] = useState('')
    const [switching, setSwitching] = useState(false)

    const currentService = useMemo(
        () => getServiceBySlug(serviceSlug) || selectedService,
        [serviceSlug, selectedService]
    )

    useSEO({
        ...SEO,
    })

    useEffect(() => saveDraft(details), [details])
    useEffect(() => setServiceSlug(selectedService.slug), [selectedService.slug])
    useReloadWhenOnline(sessionUnknown && !user, () => void refreshSession())

    const handleChange = (event) => {
        const { name, value } = event.target
        setPaymentMessage('')
        setDetails((previous) => ({
            ...previous,
            [name]: name === 'phone' ? value.replaceAll(/\D/g, '').slice(0, 10) : value,
        }))
    }

    // The address follows the choice, so a refresh keeps it. Not a navigation:
    // the router would scroll the page to the top.
    const handleService = (event) => {
        const slug = event.target.value
        setPaymentMessage('')
        setServiceSlug(slug)
        const url = new URL(window.location.href)
        url.searchParams.set('service', slug)
        window.history.replaceState(window.history.state, '', url)
    }

    // The session ended while the form was open. The popup opens over the form;
    // closing it without signing in leaves the sign-in step.
    const askToSignInAgain = () => {
        setNotice(`You need to sign in again. ${STILL_HERE}`)
        openAuthDialog({
            reason: 'booking-again',
            service: { title: currentService.title, price: currentService.checkoutLabel },
            expired: true,
            onSuccess: () => setPaymentMessage('You’re signed in again. Check your details, then continue to payment.'),
        })
    }

    const switchAccount = async () => {
        setNotice(`Choose the account to book with. ${STILL_HERE}`)
        setPaymentMessage('')
        setSwitching(true)
        await signOut()
        setSwitching(false)
    }

    const startCheckout = async (authenticatedUser = user) => {
        if (busyRef.current) return // a double click arrives before the button is disabled
        busyRef.current = true
        const start = new AbortController()
        startRef.current = start
        let checkoutOpened = false
        setStage('starting')
        setPaymentMessage('')
        let transactionId = ''
        try {
            const refreshedUser = await refreshSession({ timeoutMs: 12000 })
            start.signal.throwIfAborted()
            if (!refreshedUser?.email && !authenticatedUser?.email) {
                throw new Error('Please sign in again before checkout')
            }
            const { phone, preferredDate, preferredTime, projectBrief } = details
            const name = details.name.trim()
            const order = await openCheckoutOrder('booking', (checkoutKey) =>
                createPaymentOrder(
                    { name, phone, serviceSlug, preferredDate, preferredTime, projectBrief, checkoutKey },
                    { signal: start.signal },
                ))
            transactionId = order.transactionId
            void trackEvent('checkout_started', {
                transaction_id: transactionId,
                service_slug: serviceSlug,
                amount: order.amount,
            })

            await loadRazorpaySdk()
            // Cancelled, or the visitor went to another page while waiting.
            start.signal.throwIfAborted()
            setStage('paying')
            checkoutOpened = true
            const checkout = await openRazorpayCheckout({ order })
            if (checkout.type === 'dismissed') {
                setPaymentMessage('Checkout closed. Your booking is not confirmed and no receipt was created.')
                return
            }
            if (checkout.type === 'failed') {
                const code = String(checkout.response?.code || '').slice(0, 80)
                const reason = String(checkout.response?.reason || checkout.response?.description || '').slice(0, 200)
                await recordPaymentFailure({ transactionId, code, reason }).catch(() => undefined)
                void trackEvent('payment_failed', { transaction_id: transactionId, service_slug: serviceSlug })
                throw new Error('Payment could not be completed. You have not been charged for a successful booking.')
            }

            setStage('confirming')
            const verified = await verifyPayment({ transactionId, ...checkout.response })
            if (verified.status !== 'paid') {
                setPaymentMessage(PENDING_MESSAGE)
                return
            }

            finishCheckout('booking')
            clearDraft()
            void trackEvent('payment_verified', { transaction_id: transactionId, service_slug: serviceSlug })
            toast.success('Payment verified and booking confirmed')
            navigate(`/payment-success/${encodeURIComponent(transactionId)}`)
        } catch (error) {
            if (start.signal.aborted) {
                setPaymentMessage('Checkout cancelled. Nothing was charged.')
                return
            }
            // Refused before any order was made, so nothing can have been paid.
            if (error?.status === 401 && !checkoutOpened) {
                askToSignInAgain()
                return
            }
            const paidId = error?.code === 'CHECKOUT_ALREADY_PAID' ? error.payload?.transactionId : ''
            if (paidId) {
                toast.success(error.message)
                navigate(`/payment-success/${encodeURIComponent(paidId)}`)
                return
            }
            const message = error?.message || 'Unable to start secure checkout'
            setPaymentMessage(message)
            toast.error(message)
        } finally {
            busyRef.current = false
            setStage('')
        }
    }

    // Leaving the page stops a checkout that has not opened yet.
    useEffect(() => () => startRef.current?.abort(), [])

    const handleSubmit = async (event) => {
        event?.preventDefault()
        if (isSubmitting || isLoading) return

        if (!user?.email) {
            askToSignInAgain()
            return
        }

        await startCheckout(user)
    }

    let checkoutLabel = `Pay ${currentService.checkoutLabel}`
    if (stage === 'confirming') checkoutLabel = 'Confirming Payment...'
    else if (isSubmitting) checkoutLabel = 'Starting Secure Checkout...'
    else if (isLoading) checkoutLabel = 'Checking Sign-In...'

    // The form stays while its own checkout or its sign-in popup is running, even
    // if the session has just turned out to be over.
    const wasForm = useRef(false)
    const showForm = Boolean(user) || (wasForm.current && (isSubmitting || isAuthDialogOpen))
    let view = 'signin'
    if (showForm) view = 'form'
    else if (!sessionResolved) view = 'checking'
    else if (sessionUnknown) view = 'unknown'
    const step = { signin: 1, form: isSubmitting ? 3 : 2 }[view] || 0

    // Moving between sign-in and the form takes the keyboard and the screen
    // reader along. The first view of the page never takes focus.
    const headingRef = useRef(null)
    const lastView = useRef(view)
    useEffect(() => {
        wasForm.current = view === 'form'
        const from = lastView.current
        lastView.current = view
        if (from === view || !['signin', 'form'].includes(from)) return
        if (view === 'form') setNotice('')
        headingRef.current?.focus()
    }, [view])
    const retrySession = useCallback(() => void refreshSession(), [refreshSession])

    return (
        <ReadingPage head={HEAD} back={{ href: '/services', label: 'Services' }}>
            <Section id="booking" label="Your booking">
                <div className="ds-inset ck-body">
                    {view === 'form' ? (
                        <div>
                            <p className="rd-title">{currentService.title}</p>
                            <p className="ck-summary">{currentService.summary}</p>
                            <p className="ck-price">{currentService.checkoutLabel}</p>
                            <p className="rd-label">Final amount is validated by the server</p>
                        </div>
                    ) : (
                        // Short, so Google's button is on the first screen.
                        <div>
                            <p className="ck-service">{currentService.title} <span>{currentService.checkoutLabel}</span></p>
                            <p className="ck-change"><TextLink href="/services">See all services and prices</TextLink></p>
                        </div>
                    )}

                    <BookingSteps current={step} />

                    {/* In every state: it can be about a payment already made. */}
                    <CheckoutMessage message={paymentMessage} />

                    {view === 'checking' ? <SessionWait /> : null}
                    {view === 'unknown' ? <SessionUnknown onRetry={retrySession} /> : null}
                    {view === 'signin' ? <SignInStep busy={switching} headingRef={headingRef} notice={notice} /> : null}

                    {view === 'form' ? (
                        <div className="ck-step">
                            <h3 ref={headingRef} tabIndex={-1}>Step {step} of 3: {step === 3 ? 'Pay' : 'Details'}</h3>
                            <p className="ck-account">
                                <span>Signed in as <strong>{details.owner}</strong></span>
                                {isSubmitting ? null : <button type="button" className="ds-text-link" onClick={switchAccount}>Use another account</button>}
                            </p>

                            <form onSubmit={handleSubmit} className="ds-form">
                                <Input label="Name" name="name" value={details.name} onChange={handleChange} minLength={2} maxLength={80} required autoComplete="name" />
                                <Input label="Account email" value={details.owner} readOnly hint="From your Google account." />
                                <Input label="Phone" name="phone" value={details.phone} onChange={handleChange} inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required autoComplete="tel" />
                                <Select id="booking-service" label="Service" name="serviceSlug" value={serviceSlug} onChange={handleService} required>
                                    {servicesData.map((service) => <option key={service.slug} value={service.slug}>{service.title} · {service.checkoutLabel}</option>)}
                                </Select>
                                <Input label="Preferred date" type="date" name="preferredDate" min={minDate} value={details.preferredDate} onChange={handleChange} required />
                                <Input label="Preferred time" type="time" name="preferredTime" value={details.preferredTime} onChange={handleChange} required />
                                <Textarea wide label="Project brief" name="projectBrief" value={details.projectBrief} onChange={handleChange} maxLength={1200} placeholder="Goals, current situation, and what you need help with..." />
                                <div>
                                    <Button type="submit" kind="solid" icon={ArrowRight} disabled={isLoading} loading={isSubmitting}>
                                        {checkoutLabel}
                                    </Button>
                                </div>
                                <CheckoutWait stage={stage} onCancel={() => startRef.current?.abort()} />
                            </form>
                        </div>
                    ) : null}
                </div>
            </Section>

            <Section id="how" label="How it works">
                <ol className="rd-rows ds-inset">
                    <li className="rd-row">
                        <p className="rd-label">Step 1</p>
                        <div>
                            <p className="rd-title">Sign in with Google</p>
                            <p className="rd-note">{SIGN_IN_REASON}</p>
                        </div>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">Step 2</p>
                        <p className="rd-title">Booking details</p>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">Step 3</p>
                        <div>
                            <p className="rd-title">Pay through Razorpay</p>
                            <p className="rd-note">Card, UPI, and bank details stay inside Razorpay Checkout.</p>
                        </div>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">After paying</p>
                        <div>
                            <p className="rd-title">Confirmation</p>
                            <p className="rd-note">Payment is verified on the server before booking confirmation. A receipt and booking record are created only after payment is captured.</p>
                        </div>
                    </li>
                </ol>
            </Section>
        </ReadingPage>
    )
}

export default BookNow
