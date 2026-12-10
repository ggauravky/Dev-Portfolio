// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Suggested questions for the Ask pill's idle hint (D-151). Each one is
// something the assistant answers from its own sources, checked against its
// router (lib/chat/router.js, retrieve.js): "faq" is a knowledge-base FAQ
// question or listed alternate word for word, answered with the owner's own
// words and no model call (D-109); "structured" is answered from the site's
// records (lib/chat/structured.js); "kb" is answered from retrieved knowledge.
// Asked about Gaurav in the third person, as a visitor would type it, and
// short: the hint has about 243px (~30 characters) on a 375px phone.
//
// The first entry of every list is the generic invitation, so the pill opens
// on the same words on every page before it starts suggesting.

const GENERIC = 'Ask anything about Gaurav...'

const GENERAL = [
    'What projects has Gaurav built?', // kb: projects (q022 supporting)
    'Which AI projects has he built?', // structured: filter ai
    'What is his specialization?', // faq q008 (alternate)
    'Where has Gaurav worked?', // faq q006
    'Is Gaurav open to work?', // faq q015 (alternate)
    'How do I contact Gaurav?', // faq q016
]

// The name a visitor would type: no "(MERN Stack)" or " - Advanced Todo App"
// tail, and a long title that starts with its own product name ("Kanoon-Mate
// AI Legal Assistance Platform") is called by that name.
function projectName(title = '') {
    const clean = title.replace(/\s*\([^)]*\)/g, '').split(/\s+[-–—]\s+/)[0].trim()
    const first = clean.split(/\s+/)[0]
    if (clean.length > 24 && /^[A-Z][a-z]+-[A-Z][a-z]+$/.test(first)) return first
    return clean
}

const BY_ROUTE = [
    {
        match: (path) => path === '/projects',
        list: [
            'Which projects are live?', // structured: filter live
            'Which AI projects has he built?', // structured: filter ai
            'What is TaskNexus?', // faq q023
            'What is Kanoon-Mate?', // faq q056
        ],
    },
    {
        // A case study: questions about the project on screen, by its name.
        // A long name gets the one question, so it still fits the pill.
        match: (path) => /^\/projects\/[^/]+$/.test(path),
        list: (title) => {
            const name = projectName(title)
            if (!name) return ['Which projects are live?']
            // "Who built X?" is answered exactly from the project's team record (D-170).
            const own = name.length > 22 ? [`What is ${name}?`] : [`What is ${name}?`, `How does ${name} work?`, `Who built ${name}?`]
            return [...own, 'Which projects are live?']
        },
    },
    {
        // A service page: the page itself is the context (D-156), so "this
        // service" is answered from that service's own record.
        match: (path) => /^\/services\/[^/]+$/.test(path),
        list: [
            'What does this service include?', // page context: the service record
            'What does this service cost?', // page context: the service record
            'Which service fits my project?', // kb: services + hiring summaries (D-112)
        ],
    },
    {
        match: (path) => path === '/services',
        list: [
            'What is the cheapest service?', // structured: services cheapest
            'Which service fits my project?', // kb: services + hiring summaries (D-112)
            'How do I contact Gaurav?', // faq q016
        ],
    },
    {
        match: (path) => path === '/journey',
        list: [
            'Where has Gaurav worked?', // faq q006
            'Is Gaurav a hackathon winner?', // faq q060
            'Where does Gaurav study?', // faq q003
        ],
    },
    {
        match: (path) => path === '/skills',
        list: [
            'Which projects use React?', // structured: filter react
            'What is his specialization?', // faq q008 (alternate)
            "What is Gaurav's AI education?", // faq q005
        ],
    },
    {
        match: (path) => path === '/about',
        list: [
            'Who is Gaurav Kumar Yadav?', // faq q001
            "What are Gaurav's career goals?", // faq q014
            "What is Gaurav's AI education?", // faq q005
        ],
    },
    {
        // An article: answered from the article being read (D-156).
        match: (path) => /^\/blog\/[^/]+$/.test(path),
        list: [
            'Summarize this article', // page context: the article's sections, in order (D-170)
            'Who wrote this article?', // exact: the article record (lib/chat/facts.js)
            'What sources does it cite?', // exact: the article's references
        ],
    },
    {
        match: (path) => path === '/blog',
        list: [
            'How does he debug hard bugs?', // kb: q013 (supporting)
            'What is his specialization?', // faq q008 (alternate)
        ],
    },
    {
        match: (path) => path === '/contact',
        list: [
            'Is Gaurav open to work?', // faq q015 (alternate)
            'How do I contact Gaurav?', // faq q016
            'Which service fits my project?', // kb
        ],
    },
]

/** The hint list for a page: the invitation, the page's own, then general ones. */
export function suggestionsFor(pathname = '/', title = '') {
    const path = pathname.replace(/\/+$/, '') || '/'
    const route = BY_ROUTE.find((r) => r.match(path))
    const own = route ? (typeof route.list === 'function' ? route.list(title) : route.list) : []
    const seen = new Set()
    return [GENERIC, ...own, ...GENERAL].filter((q) => (seen.has(q) ? false : (seen.add(q), true))).slice(0, 7)
}

/** The invitation is not a question: sending it would ask nothing. */
export const isQuestion = (text) => Boolean(text) && text !== GENERIC

export { GENERIC as ASK_PLACEHOLDER }
