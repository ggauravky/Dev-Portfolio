// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// How booking, paying and refunds work, in the owner's words (D-237). The
// Services and Refund pages show these texts, and the assistant answers from
// them (lib/chat/siteHelp.js), so the two can't say different things. After an
// edit run `npm run chat:index`. The rules themselves are in servicesData.js.

import { PRICE_RULE, REFUND_RULE } from './servicesData.js'

/** The three steps on /booknow, and what is said about signing in (D-242). */
export const BOOKING_STAGES = ['Sign in', 'Details', 'Pay']
export const SIGN_IN_REASON = 'So your booking and receipt stay linked to you.'
export const SIGN_IN_REQUIRED = 'Sign-in with Google is required to book.'

export const BOOKING_STEPS = [
    'Read the service page and confirm it fits.',
    'Sign in with Google, then add your details and preferred schedule.',
    'Pay through Razorpay; the booking is confirmed once the server verifies the payment.',
]

export const BOOKING_TRUST = [
    ['Price', `${PRICE_RULE} The server sets the price and verifies the captured payment before confirming a booking.`],
    ['Refunds', REFUND_RULE],
    ['Card data', 'Razorpay Checkout handles payment details; this site stores only the identifiers needed to verify the transaction.'],
    ['Your data', 'Booking details are used only for booking and delivery communication.'],
    ['Proof', 'Projects and GitHub repositories are public, so you can check the work before booking.'],
]

export const REFUND_POLICY = {
    delivery: 'Most services are delivered digitally via email, call, or direct support sessions. Development work timelines are shared before work starts.',
    eligible: [
        REFUND_RULE,
        'Partial refund may be considered for development services based on completed scope.',
        'No refund after full service delivery (for example, completed mentoring/review session).',
    ],
    notRefundable: [
        'Missed sessions without prior notice.',
        'Change of mind after successful completion.',
        'Delays caused by missing information from the client side.',
    ],
    request: 'If I do not deliver, you can ask at any time. For any other refund, send the request within 3 days of payment. Include your payment ID and issue summary.',
    subject: 'Refund Request - Payment ID',
    security: 'Payments use Razorpay Standard Checkout. No card number, CVV, UPI PIN, or bank credential is stored on this website.',
}
