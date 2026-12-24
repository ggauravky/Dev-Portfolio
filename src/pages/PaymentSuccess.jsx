import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Download } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { fetchPaymentReceipt, fetchPaymentTransaction } from '../services/payment'
import { trackEvent } from '../utils/analytics'
import { useReloadWhenOnline, useSlow } from '../hooks/useConnection'
import { isUnanswered } from '../lib/request'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import '../styles/checkout.css'

const SEO = staticSeo('/payment-success')

const formatDate = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Not available'
    return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function PaymentSuccess() {
    const { transactionId = '' } = useParams()
    const { isAuthenticated, isLoading, sessionUnknown, refreshSession } = useAuth({ requireSession: true })
    const [transaction, setTransaction] = useState(null)
    const [pageError, setPageError] = useState('')
    const [isFetching, setIsFetching] = useState(true)
    const [canRetry, setCanRetry] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const slow = useSlow(isLoading || isFetching)
    const [isDownloading, setIsDownloading] = useState(false)
    const isSupport = transaction?.flowType === 'support'

    useSEO({
        ...SEO,
    })

    useEffect(() => {
        if (isLoading) return
        if (!isAuthenticated) {
            // No answer is not "signed out".
            setCanRetry(sessionUnknown)
            setPageError(sessionUnknown
                ? 'The server isn’t answering, so this payment can’t be shown yet. This page only displays it: your payment isn’t affected.'
                : 'Please sign in with the account used for this payment.')
            setIsFetching(false)
            return
        }

        let cancelled = false
        setIsFetching(true)
        setCanRetry(false)
        fetchPaymentTransaction(transactionId)
            .then((data) => {
                if (cancelled) return
                setTransaction(data)
                setPageError('')
                if (data.status === 'paid') {
                    void trackEvent('payment_success', { transaction_id: data.transactionId, service_slug: data.serviceSlug, flow_type: data.flowType })
                }
            })
            .catch((error) => {
                if (cancelled) return
                setCanRetry(isUnanswered(error))
                setPageError(isUnanswered(error) ? `${error.message} This page only displays the payment: the payment itself isn’t affected.` : error?.message || 'Unable to load this payment')
            })
            .finally(() => {
                if (!cancelled) setIsFetching(false)
            })
        return () => { cancelled = true }
    }, [attempt, isAuthenticated, isLoading, sessionUnknown, transactionId])

    const retry = () => {
        if (isAuthenticated) setAttempt((n) => n + 1)
        else void refreshSession()
    }
    useReloadWhenOnline(canRetry, retry)

    const downloadReceipt = async () => {
        if (!transaction?.transactionId || isDownloading) return
        setIsDownloading(true)
        try {
            const blob = await fetchPaymentReceipt(transaction.transactionId)
            const url = URL.createObjectURL(blob)
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = `payment-receipt-${transaction.receiptNumber}.pdf`
            document.body.appendChild(anchor)
            anchor.click()
            anchor.remove()
            URL.revokeObjectURL(url)
            void trackEvent('receipt_downloaded', { transaction_id: transaction.transactionId })
            toast.success('Receipt downloaded')
        } catch (error) {
            toast.error(error?.message || 'Unable to download receipt')
        } finally {
            setIsDownloading(false)
        }
    }

    if (isLoading || isFetching) {
        return (
            <Page>
                <BackRow href="/" label="Home" />
                <p className="ck-loading ds-inset" role="status">{slow ? 'Still loading. The server may be waking up, which can take up to a minute.' : 'Loading payment...'}</p>
            </Page>
        )
    }

    if (pageError || !transaction) {
        return (
            <ReadingPage
                head={{ rail: ['Payment'], title: 'Payment details unavailable', lede: pageError || 'This transaction could not be found.' }}
                alert
                actions={(
                    <>
                        {canRetry ? <Button kind="solid" onClick={retry}>Try again</Button> : null}
                        <Button kind={canRetry ? 'outline' : 'solid'} href="/services">Back to services</Button>
                    </>
                )}
            >
                {null}
            </ReadingPage>
        )
    }

    const isPaid = transaction.status === 'paid'
    const isFailed = transaction.status === 'failed'
    const back = isSupport ? { href: '/', label: 'Home' } : { href: '/services', label: 'Services' }

    const title = isPaid ? (isSupport ? 'Thanks for the support.' : 'Payment confirmed.') : isFailed ? 'Payment failed.' : 'Payment pending.'
    const lede = isPaid
        ? isSupport
            ? transaction.receiptEmailSent
                ? `Thank you for your support. A receipt has been sent to ${transaction.email}.`
                : 'Thank you for your support. The receipt is ready to download below; email delivery may still be pending.'
            : transaction.receiptEmailSent
                ? `Your booking is confirmed. A receipt has been sent to ${transaction.email}.`
                : 'Your booking is confirmed. The receipt is ready to download below; email delivery may still be pending.'
        : isFailed
            ? isSupport
                ? 'This support payment was not confirmed. You can return home or try again from the support page.'
                : 'This booking was not confirmed. You can return to services and start a fresh checkout.'
            : 'Razorpay has not confirmed a captured payment yet. Check My Activity shortly.'

    const rows = [
        [isSupport ? 'Type' : 'Service', isSupport ? 'Support Contribution' : transaction.serviceName],
        ['Amount', `INR ${Number(transaction.amount).toLocaleString('en-IN')}`],
        ['Receipt', transaction.receiptNumber || 'Pending'],
        ['Payment ID', transaction.razorpayPaymentId || 'Pending'],
        ['Date', formatDate(transaction.paidAt || transaction.createdAt)],
        ['Provider', 'Razorpay'],
    ]

    return (
        <ReadingPage
            head={{ rail: ['Payment', 'Server-verified'], title, lede }}
            back={back}
            actions={(
                <>
                    {isPaid ? (
                        <Button kind="solid" icon={Download} onClick={downloadReceipt} loading={isDownloading}>
                            {isDownloading ? 'Preparing...' : 'Download receipt'}
                        </Button>
                    ) : null}
                    <Button href="/my-activity?tab=payments">View My Activity</Button>
                </>
            )}
        >
            <Section id="details" label="Details">
                <dl className="rd-rows ds-inset">
                    {rows.map(([label, value]) => (
                        <div key={label} className="rd-row">
                            <dt className="rd-label">{label}</dt>
                            <dd className="ck-value">{value}</dd>
                        </div>
                    ))}
                </dl>
            </Section>
        </ReadingPage>
    )
}

export default PaymentSuccess
