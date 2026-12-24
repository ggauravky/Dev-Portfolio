import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowRight } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import useAuth from '../hooks/useAuth'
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
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import { Input, Select, Textarea } from '../components/controls/Field'
import '../styles/checkout.css'
import { finishCheckout, openCheckoutOrder } from '../lib/checkoutKey'

const SEO = staticSeo('/booknow')

const HEAD = {
    rail: ['Booking', 'Razorpay checkout'],
    title: 'Book a service',
    lede: 'Choose a service, share your requirements, and continue to secure hosted checkout.',
}

const getMinBookDate = () => {
    const date = new Date()
    date.setDate(date.getDate() + 2)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

function BookNow() {
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const { user, isAuthenticated, isLoading, openAuthDialog, refreshSession } = useAuth({ requireSession: true })
    const requestedService = params.get('service')
    const selectedService = getServiceBySlug(requestedService) || servicesData[0]
    const minDate = useMemo(getMinBookDate, [])
    const [form, setForm] = useState({
        name: '',
        phone: '',
        serviceSlug: selectedService.slug,
        preferredDate: minDate,
        preferredTime: '10:00',
        projectBrief: '',
    })
    const [stage, setStage] = useState('') // '' | starting | paying | confirming
    const isSubmitting = stage !== ''
    const startRef = useRef(null)
    const [paymentMessage, setPaymentMessage] = useState('')

    const currentService = useMemo(
        () => getServiceBySlug(form.serviceSlug) || selectedService,
        [form.serviceSlug, selectedService]
    )

    useSEO({
        ...SEO,
    })

    useEffect(() => {
        if (!user) return
        setForm((previous) => ({
            ...previous,
            name: previous.name || user.displayName || user.name || '',
        }))
    }, [user])

    useEffect(() => {
        setForm((previous) => ({ ...previous, serviceSlug: selectedService.slug }))
    }, [selectedService.slug])

    const handleChange = (event) => {
        const { name, value } = event.target
        setPaymentMessage('')
        setForm((previous) => ({
            ...previous,
            [name]: name === 'phone' ? value.replaceAll(/\D/g, '').slice(0, 10) : value,
        }))
    }

    const startCheckout = async (authenticatedUser = user) => {
        if (isSubmitting) return
        const start = new AbortController()
        startRef.current = start
        setStage('starting')
        setPaymentMessage('')
        let transactionId = ''
        try {
            const refreshedUser = await refreshSession({ timeoutMs: 12000 })
            start.signal.throwIfAborted()
            if (!refreshedUser?.email && !authenticatedUser?.email) {
                throw new Error('Please sign in again before checkout')
            }
            const name = form.name.trim()
            const order = await openCheckoutOrder('booking', (checkoutKey) =>
                createPaymentOrder({ ...form, name, checkoutKey }, { signal: start.signal }))
            transactionId = order.transactionId
            void trackEvent('checkout_started', {
                transaction_id: transactionId,
                service_slug: form.serviceSlug,
                amount: order.amount,
            })

            await loadRazorpaySdk()
            // Cancelled, or the visitor went to another page while waiting.
            start.signal.throwIfAborted()
            setStage('paying')
            const checkout = await openRazorpayCheckout({ order })
            if (checkout.type === 'dismissed') {
                setPaymentMessage('Checkout closed. Your booking is not confirmed and no receipt was created.')
                return
            }
            if (checkout.type === 'failed') {
                const code = String(checkout.response?.code || '').slice(0, 80)
                const reason = String(checkout.response?.reason || checkout.response?.description || '').slice(0, 200)
                await recordPaymentFailure({ transactionId, code, reason }).catch(() => undefined)
                void trackEvent('payment_failed', { transaction_id: transactionId, service_slug: form.serviceSlug })
                throw new Error('Payment could not be completed. You have not been charged for a successful booking.')
            }

            setStage('confirming')
            const verified = await verifyPayment({ transactionId, ...checkout.response })
            if (verified.status !== 'paid') {
                setPaymentMessage(PENDING_MESSAGE)
                return
            }

            finishCheckout('booking')
            void trackEvent('payment_verified', { transaction_id: transactionId, service_slug: form.serviceSlug })
            toast.success('Payment verified and booking confirmed')
            navigate(`/payment-success/${encodeURIComponent(transactionId)}`)
        } catch (error) {
            if (start.signal.aborted) {
                setPaymentMessage('Checkout cancelled. Nothing was charged.')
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
            setStage('')
        }
    }

    // Leaving the page stops a checkout that has not opened yet.
    useEffect(() => () => startRef.current?.abort(), [])

    const handleSubmit = async (event) => {
        event?.preventDefault()
        if (isSubmitting || isLoading) return

        if (!isAuthenticated || !user?.email) {
            openAuthDialog({
                reason: 'checkout',
                onSuccess: (authenticatedUser) => startCheckout(authenticatedUser),
            })
            return
        }

        await startCheckout(user)
    }

    let checkoutLabel = `Pay ${currentService.checkoutLabel}`
    if (stage === 'confirming') checkoutLabel = 'Confirming Payment...'
    else if (isSubmitting) checkoutLabel = 'Starting Secure Checkout...'
    else if (isLoading) checkoutLabel = 'Checking Sign-In...'
    else if (!isAuthenticated) checkoutLabel = 'Sign In to Continue'

    return (
        <ReadingPage head={HEAD} back={{ href: '/services', label: 'Services' }}>
            <Section id="booking" label="Your booking">
                <div className="ds-inset ck-body">
                    <div>
                        <p className="rd-title">{currentService.title}</p>
                        <p className="ck-summary">{currentService.summary}</p>
                        <p className="ck-price">{currentService.checkoutLabel}</p>
                        <p className="rd-label">Final amount is validated by the server</p>
                    </div>

                    <CheckoutMessage message={paymentMessage} />

                    <form onSubmit={handleSubmit} className="ds-form">
                        <Input label="Name" name="name" value={form.name} onChange={handleChange} minLength={2} maxLength={80} required autoComplete="name" />
                        <Input label="Account email" value={user?.email || 'Sign in to continue'} readOnly />
                        <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required autoComplete="tel" />
                        <Select id="booking-service" label="Service" name="serviceSlug" value={form.serviceSlug} onChange={handleChange} required>
                            {servicesData.map((service) => <option key={service.slug} value={service.slug}>{service.title} · {service.checkoutLabel}</option>)}
                        </Select>
                        <Input label="Preferred date" type="date" name="preferredDate" min={minDate} value={form.preferredDate} onChange={handleChange} required />
                        <Input label="Preferred time" type="time" name="preferredTime" value={form.preferredTime} onChange={handleChange} required />
                        <Textarea wide label="Project brief" name="projectBrief" value={form.projectBrief} onChange={handleChange} maxLength={1200} placeholder="Goals, current situation, and what you need help with..." />
                        <div>
                            <Button type="submit" kind="solid" icon={ArrowRight} disabled={isLoading} loading={isSubmitting}>
                                {checkoutLabel}
                            </Button>
                        </div>
                        <CheckoutWait stage={stage} onCancel={() => startRef.current?.abort()} />
                    </form>
                </div>
            </Section>

            <Section id="how" label="How it works">
                <ol className="rd-rows ds-inset">
                    <li className="rd-row">
                        <p className="rd-label">Step 1</p>
                        <div>
                            <p className="rd-title">Google sign-in</p>
                            {isAuthenticated ? <p className="rd-note">Signed in</p> : null}
                        </div>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">Step 2</p>
                        <p className="rd-title">Booking brief</p>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">Step 3</p>
                        <div>
                            <p className="rd-title">Razorpay</p>
                            <p className="rd-note">Card, UPI, and bank details stay inside Razorpay Checkout.</p>
                        </div>
                    </li>
                    <li className="rd-row">
                        <p className="rd-label">Step 4</p>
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
