// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Help entries for the assistant (D-237): how to book, pay, get a refund, see
// the resume. Each answer is put together from the text the site itself shows
// (src/data/bookingHelp.js, servicesData.js, siteStatus.js), so nothing here is
// a rule of its own. They are FAQ records like the owner's (knowledge.js): a
// question close to one gets the answer as written, with no model call; other
// questions get it as evidence.
// `ask` holds other ways visitors say it, in English, Hinglish and Hindi. Add a
// phrasing here when a question misses, not a rule in the router.

import { BOOKING_STEPS, BOOKING_TRUST, REFUND_POLICY } from '../../src/data/bookingHelp.js'

const EMAIL = 'gaurav.ky.work@gmail.com'
const MAIL = `[${EMAIL}](mailto:${EMAIL})`
const list = (items) => items.map((item) => `- ${item}`).join('\n')
const trust = Object.fromEntries(BOOKING_TRUST)

export function helpEntries({ services = [], siteStatus = null, profiles = [] } = {}) {
    if (!services.length) return []
    const prices = services.map((s) => `- **${s.title}**: ${s.priceLabel} (${s.path})`).join('\n')
    const reschedule = services
        .map((s) => [s, (s.pricingFaq || []).find((f) => /reschedule/i.test(f.question))?.answer.match(/^[^.]*reschedul[^.]*\./i)?.[0]])
        .filter(([, rule]) => rule)
    const delivery = services.map((s) => `- **${s.title}**: ${s.deliveryWindow || s.timeline}`).join('\n')
    const leetcode = profiles.find((p) => p.id === 'leetcode')?.url
    return [
        {
            id: 'booking', url: '/booknow', page: 'Book a service',
            question: 'How do I book a service?',
            ask: ['how to book a service', 'how can I book', 'booking process', 'steps to book', 'how do I order a service', 'I want to book him', 'how do I hire him for a service', 'how do I start a project with him',
                'service book kaise kare', 'booking kaise karu', 'service kaise book karein', 'सर्विस कैसे बुक करें', 'बुकिंग कैसे करें'],
            answer: `Book on the Book now page (/booknow):\n${BOOKING_STEPS.map((step, i) => `${i + 1}. ${step}`).join('\n')}\n\nNot sure which service fits? Ask first at ${MAIL}.`,
        },
        {
            id: 'payment', url: '/booknow', page: 'Book a service',
            question: 'How do I pay?',
            ask: ['how to pay', 'payment methods', 'which payment method', 'how does payment work', 'can I pay online', 'do you accept upi', 'payment kaise kare', 'paise kaise bheju', 'भुगतान कैसे करें', 'पेमेंट कैसे करें'],
            answer: `You pay online through Razorpay when you book on the Book now page (/booknow), after signing in. The booking is confirmed once the server verifies the payment.\n\n${trust.Price}`,
        },
        {
            id: 'payment-safety', url: '/refund', page: 'Refund policy',
            question: 'Is it safe to pay here?',
            ask: ['is payment safe', 'is my card data safe', 'do you store card details', 'is my card data safe if I pay here', 'is the payment secure', 'payment safe hai kya', 'card details save hote hai kya'],
            answer: `Yes, Razorpay handles the payment, not this site. In the site’s own words: “${REFUND_POLICY.security}”`,
        },
        {
            id: 'refund', url: '/refund', page: 'Refund policy',
            question: 'What is the refund policy?',
            ask: ['refund policy', 'what is your refund policy', 'can I get a refund', 'do you give refunds', 'is it refundable', 'when is there no refund', 'refund rules', 'refund milega kya', 'refund policy kya hai', 'paisa wapas milega kya',
                'रिफंड मिलेगा क्या', 'रिफंड पॉलिसी क्या है'],
            answer: `The refund policy, in Gaurav’s own words:\n${list(REFUND_POLICY.eligible)}\n\nNot refundable:\n${list(REFUND_POLICY.notRefundable)}\n\nThe full policy is on the Refund page (/refund).`,
        },
        {
            id: 'refund-request', url: '/refund', page: 'Refund policy',
            question: 'How do I ask for a refund?',
            ask: ['how to get a refund', 'request a refund', 'I want my money back', 'I want my money back, what do I do', 'cancel my booking and refund', 'how do I cancel my booking', 'refund kaise milega', 'paise wapas chahiye', 'refund kaise le', 'रिफंड कैसे मिलेगा', 'पैसे वापस कैसे मिलेंगे'],
            answer: `Email ${MAIL} with the subject “${REFUND_POLICY.subject}”, your payment ID and what went wrong.\n\nIn Gaurav’s own words: “${REFUND_POLICY.request}”\n\nWhat can be refunded is on the Refund page (/refund).`,
        },
        {
            id: 'payment-problem', url: '/booknow', page: 'Book a service',
            question: 'My payment failed or is stuck. What should I do?',
            ask: ['payment failed', 'payment failed but money was deducted', 'my payment failed but money was deducted', 'money deducted but booking not confirmed', 'payment pending', 'paid but no confirmation', 'payment stuck',
                'payment fail ho gaya paise kat gaye', 'पेमेंट फेल हो गया पैसे कट गए'],
            answer: `Please don’t pay again yet. A booking is confirmed only once the server verifies the payment, and a payment still being confirmed shows in My Activity (/my-activity) shortly.\n\nIf it doesn’t, email ${MAIL} with your payment ID and what happened.`,
        },
        {
            id: 'reschedule', url: '/services', page: 'Services',
            question: 'Can I reschedule a booking?',
            ask: ['can I reschedule my booking', 'change my booking date', 'change the time of my booking', 'move my session', 'booking reschedule ho sakti hai', 'booking ki date change'],
            answer: `Yes, before the work starts:\n${reschedule.map(([s, rule]) => `- **${s.title}**: ${rule}`).join('\n')}\n\nEmail ${MAIL} to change the date.`,
        },
        {
            id: 'account', url: '/booknow', page: 'Book a service',
            question: 'Do I need an account to book?',
            ask: ['do I need to sign in to book', 'do I have to log in', 'is login required', 'can I book without an account', 'why do I need to sign in', 'login zaroori hai kya', 'account banana padega kya'],
            answer: 'Yes, you sign in with Google first (/booknow), so your booking and receipt stay linked to you. Then you add your details and pay. Reading the site and asking questions here need no account.',
        },
        {
            id: 'prices', url: '/services', page: 'Services',
            question: 'How much does a website cost?',
            ask: ['how much does it cost to build a website', 'website price', 'cost of a website', 'how much for a website', 'how much do you charge for a website', 'how much does an app cost', 'price of an app', 'what does it cost to build an app', 'pricing', 'price list', 'what are the prices',
                'website banwane ka kitna paisa lagega', 'website ka price', 'website ka kharcha kitna hai', 'app banwane ka kitna lagega', 'वेबसाइट बनाने का कितना खर्च आएगा', 'वेबसाइट की कीमत क्या है'],
            answer: `It depends on the scope. These are the starting prices:\n${prices}\n\n${services[0] ? trust.Price.split('. ')[0] : ''}. For a quote, email ${MAIL} with what you need.`,
        },
        {
            id: 'services', url: '/services', page: 'Services',
            question: 'What services does he offer?',
            ask: ['what services do you offer', 'which services are available', 'list his services', 'what can I hire him for', 'services offered', 'kaunsi services dete ho', 'wo kya services dete hain', 'कौन सी सर्विस देते हैं'],
            answer: `He offers ${services.length} paid services, done remotely:\n${prices}\n\nThe Services page (/services) says what each one includes.`,
        },
        {
            id: 'budget', url: '/services', page: 'Services',
            question: 'What can he do within my budget?',
            ask: ['can he do something in my budget', 'my budget is 2000', 'I have a small budget', 'can he do something in 1000 to 5000 budget', 'low budget website', 'kam budget me website', 'mera budget kam hai'],
            answer: `These are the starting prices:\n${prices}\n\nThe final price depends on the scope, and any extra is agreed with you before work starts. Email ${MAIL} with your budget and what you need.`,
        },
        {
            id: 'delivery', url: '/services', page: 'Services',
            question: 'How long does the work take?',
            ask: ['delivery time', 'how many days will it take', 'how long does it take to build a website', 'when will I get my website', 'turnaround time', 'website kitne din me ban jayegi', 'kitne din lagenge', 'कितने दिन लगेंगे'],
            answer: `It depends on the service:\n${delivery}\n\nTimelines for development work are shared before work starts.`,
        },
        {
            id: 'build-for-me', url: '/services', page: 'Services',
            question: 'Can he build a website or an app for me?',
            ask: ['can he build an app for my startup', 'can he make a website for my business', 'I need a developer', 'I need a website', 'can you build my app', 'does he take freelance projects', 'mujhe website banwani hai', 'mere liye app bana sakte ho', 'मुझे वेबसाइट बनवानी है'],
            answer: `Yes, he takes on paid work:\n${prices}\n\nThe Full Stack Development service covers a complete app. Book on the Book now page (/booknow), or email ${MAIL} to talk it through first.`,
        },
        {
            id: 'support', url: '/support', page: 'Support my work',
            question: 'How can I support his work?',
            ask: ['how can I donate', 'can I donate', 'how can I support his work with a donation', 'buy him a coffee', 'support gaurav', 'donate kaise kare'],
            answer: 'You can support his work on the Support page (/support). It is optional, and not payment for a service.',
        },
        ...(leetcode ? [{
            id: 'leetcode-rank', url: leetcode, page: 'LeetCode',
            question: 'What is his LeetCode ranking?',
            ask: ['his ranking on leetcode', 'leetcode rank', 'leetcode rating', 'what is his rank on leetcode', 'leetcode contest rating', 'leetcode score', 'leetcode ranking kya hai'],
            answer: `The site doesn’t list a LeetCode ranking or contest rating. His profile has the current numbers: [${leetcode.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}](${leetcode}).`,
        }] : []),
        ...(siteStatus?.resumeUrl ? [{
            id: 'resume', url: siteStatus.resumeUrl, page: 'Resume',
            question: 'Can I see his resume?',
            ask: ['resume', 'cv', 'show me his resume', 'download resume', 'give me his cv', 'where is his resume', 'resume link', 'resume dikhao', 'resume chahiye', 'रिज्यूमे दिखाओ'],
            answer: `Yes: [open his resume](${siteStatus.resumeUrl}) (PDF). For a role, email ${MAIL}.`,
        }] : []),
    ]
}

/** The entries as FAQ chunks (the same shape as the owner's in knowledge.js). */
export const helpChunks = (data) => helpEntries(data).map((h) => ({
    id: `help:${h.id}`,
    type: 'faq',
    title: h.question,
    url: h.url,
    page: h.page,
    group: 'help',
    status: 'the site’s own text',
    summary: h.answer.split('\n')[0].replace(/:$/, '.'),
    contextChars: 1600,
    faq: { question: h.question, alternates: h.ask, answer: h.answer, category: 'services', priority: 'high' },
    text: [`Question: ${h.question}`, `Also asked as: ${h.ask.join('; ')}`, `Answer (the site’s own text): ${h.answer}`].join('\n'),
}))
