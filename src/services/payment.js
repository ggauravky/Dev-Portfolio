import { API_BASE as API_URL } from './apiBase.js'
import { isUnanswered, request, requestData } from '../lib/request.js'

const RAZORPAY_SDK_URL = 'https://checkout.razorpay.com/v1/checkout.js'
const SDK_ERROR = 'Razorpay Checkout couldn’t load. Check your connection or ad blocker, then try again. Nothing was charged.'

let razorpaySdkPromise = null

const requestPaymentApi = (endpoint, options = {}) => requestData(`${API_URL}${endpoint}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
})

export const createPaymentOrder = (booking, options = {}) => requestPaymentApi('/api/payment/create-order', {
    method: 'POST',
    body: JSON.stringify(booking),
    ...options,
})

export const createSupportPaymentOrder = (support, options = {}) => requestPaymentApi('/api/payment/create-support-order', {
    method: 'POST',
    body: JSON.stringify(support),
    ...options,
})

/**
 * Called only after Razorpay reported success. If our server doesn't answer, the
 * payment is unconfirmed, not failed: the webhook still settles it. Reporting a
 * failure here would invite a second payment.
 */
export const verifyPayment = (payload) => requestPaymentApi('/api/payment/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
}).catch((error) => {
    if (isUnanswered(error)) return { status: 'pending' }
    throw error
})

export const recordPaymentFailure = (payload) => requestPaymentApi('/api/payment/failure', {
    method: 'POST',
    body: JSON.stringify(payload),
})

export const fetchPaymentTransaction = (transactionId) =>
    requestPaymentApi(`/api/payment/transaction/${encodeURIComponent(transactionId)}`, { method: 'GET' })

export const fetchPaymentReceipt = (transactionId) =>
    request(`${API_URL}/api/payment/${encodeURIComponent(transactionId)}/receipt`, { credentials: 'include', read: 'blob' })

export const loadRazorpaySdk = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return Promise.reject(new Error('Razorpay Checkout requires a browser'))
    }
    if (window.Razorpay) return Promise.resolve(window.Razorpay)
    if (razorpaySdkPromise) return razorpaySdkPromise

    razorpaySdkPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-razorpay-checkout="true"]')
        let timeoutId
        const finish = (callback) => {
            window.clearTimeout(timeoutId)
            callback()
        }
        const handleLoad = () => finish(() => window.Razorpay
            ? resolve(window.Razorpay)
            : reject(new Error(SDK_ERROR)))
        const handleError = () => {
            window.clearTimeout(timeoutId)
            document.querySelector('script[data-razorpay-checkout="true"]')?.remove()
            reject(new Error(SDK_ERROR))
        }

        timeoutId = window.setTimeout(() => {
            document.querySelector('script[data-razorpay-checkout="true"]')?.remove()
            reject(new Error(SDK_ERROR))
        }, 12000)

        if (existing) {
            existing.addEventListener('load', handleLoad, { once: true })
            existing.addEventListener('error', handleError, { once: true })
            return
        }

        const script = document.createElement('script')
        script.src = RAZORPAY_SDK_URL
        script.async = true
        script.dataset.razorpayCheckout = 'true'
        script.addEventListener('load', handleLoad, { once: true })
        script.addEventListener('error', handleError, { once: true })
        document.head.appendChild(script)
    }).catch((error) => {
        razorpaySdkPromise = null
        throw error
    })

    return razorpaySdkPromise
}

export const openRazorpayCheckout = async ({ order, onOpen }) => {
    const RazorpayCheckout = await loadRazorpaySdk()

    return new Promise((resolve, reject) => {
        let settled = false
        const settle = (value) => {
            if (settled) return
            settled = true
            resolve(value)
        }

        try {
            const checkout = new RazorpayCheckout({
                key: order.keyId,
                amount: order.amountPaise,
                currency: order.currency,
                name: 'Gaurav Kumar Yadav',
                description: order.flowType === 'support' ? "Support Gaurav's Work" : order.serviceName,
                order_id: order.razorpayOrderId,
                prefill: order.prefill,
                theme: { color: '#171717' },
                handler: (response) => settle({ type: 'success', response }),
                modal: { ondismiss: () => settle({ type: 'dismissed' }), escape: true },
            })

            checkout.on('payment.failed', (response) => settle({ type: 'failed', response: response?.error || {} }))
            onOpen?.()
            checkout.open()
        } catch (error) {
            reject(error)
        }
    })
}
