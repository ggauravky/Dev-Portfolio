// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// How this website works: the page at /projects/dev-portfolio, and what the
// assistant knows about itself (lib/chat/corpus.js). Every box and arrow was
// checked against the code on 2026-12-25 (D-241, D-243); change it here when the
// code changes. Public text: no limits, prompt, keys, private addresses or abuse
// rules. The test numbers come from `npm run study:counts`.

import type { Diagram } from './projectDiagrams'
import counts from './studyCounts.json' with { type: 'json' }

export const why = [
    'A résumé can list my projects, but it can’t show how I build them.',
    'So this is not just a portfolio, but a working product.',
]

export type Part = { id: 'chat' | 'booking' | 'projects' | 'blog' | 'system'; title: string; text: string; href: string }
export const parts: readonly Part[] = [
    { id: 'chat', title: 'AI chat', text: 'Answers from my own content', href: '#chat' },
    { id: 'booking', title: 'Booking and payments', text: 'Protected against double payment', href: '#booking' },
    { id: 'projects', title: 'Case studies', text: 'How each project works', href: '/projects' },
    { id: 'blog', title: 'Articles', text: 'Notes on what I learn', href: '/blog' },
    { id: 'system', title: 'Architecture', text: 'Separate website, API and database', href: '#system' },
]

export type Chapter = {
    /** The section's id on the page. */
    id: string
    title: string
    diagram: Diagram & { text: string }
    caption: string
    shows: string
    points: readonly string[]
}

export const system: Chapter = {
    id: 'system',
    title: 'The whole portfolio',
    diagram: {
        key: 'site',
        nodes: {
            visitor: [0, 1, 'Visitor', 'browser'],
            site: [1, 1, 'React site', 'Vercel'],
            chat: [2, 0, 'Chat function', 'Vercel'],
            api: [2, 2, 'Express API', 'Render'],
            models: [3, 0, 'AI models', 'writing'],
            db: [2, 1, 'MongoDB', 'database'],
            razorpay: [3, 1.5, 'Razorpay', 'payments'],
            google: [3, 2.5, 'Google', 'sign-in'],
        },
        edges: [
            ['visitor', 'site'], ['site', 'chat'], ['site', 'api'],
            ['chat', 'models'], ['chat', 'db', 'v'], ['api', 'db', 'v'], ['api', 'razorpay'], ['api', 'google'],
        ],
        narrow: {
            places: { visitor: [0, 0], site: [0, 1], chat: [0, 2], models: [1, 2], db: [0, 3], api: [0, 4], razorpay: [1, 4], google: [1, 5] },
            edges: [
                ['visitor', 'site', 'v'], ['site', 'chat', 'v'], ['site', 'api', 'left'],
                ['chat', 'models'], ['chat', 'db', 'v'], ['api', 'db', 'v'], ['api', 'razorpay'], ['api', 'google'],
            ],
        },
        text: 'A visitor opens the React site on Vercel. The site calls two things: a chat function on Vercel, and an Express API on Render. The chat function uses the AI models and MongoDB. The API uses MongoDB, Razorpay for payments and Google for sign-in.',
    },
    caption: 'Arrows show who calls whom',
    shows: 'The website, the chat and the API are separate parts that share one database.',
    points: [
        'Pages are ready-made HTML, so they open even while the API is asleep.',
        'The chat runs apart from the API that handles payments.',
        'Account requests use this site’s own address, because browsers block other sites’ cookies.',
    ],
}

export const chat: Chapter = {
    id: 'chat',
    title: 'How the AI chat works',
    diagram: {
        key: 'data',
        dashed: ['model-backup', 'backup-check'],
        flow: [
            ['question', 'limits', 'data', 'answer'],
            ['question', 'limits', 'search', 'model', 'check', 'answer'],
            ['model', 'backup', 'check', 'answer'],
        ],
        nodes: {
            question: [0, 0, 'Question', 'yours'],
            limits: [1, 0, 'Safety, limits', 'code'],
            data: [2, 0, 'My data', 'exact answer'],
            answer: [3, 0, 'Answer', 'with links'],
            search: [1, 1, 'Search', 'my content'],
            model: [2, 1, 'AI model', 'Groq or Gemini'],
            check: [3, 1, 'Fact check', 'code'],
            backup: [2, 2, 'Backup model', 'the other one'],
        },
        edges: [
            ['question', 'limits'], ['limits', 'data'], ['data', 'answer'], ['limits', 'search', 'v'],
            ['search', 'model'], ['model', 'check'], ['check', 'answer', 'v'], ['model', 'backup', 'v'], ['backup', 'check', 'hv'],
        ],
        narrow: {
            places: { question: [0, 0], limits: [0, 1], data: [1, 1], search: [0, 2], model: [0, 3], backup: [1, 3], check: [0, 4], answer: [0, 5] },
            edges: [
                ['question', 'limits', 'v'], ['limits', 'data'], ['limits', 'search', 'v'], ['search', 'model', 'v'], ['model', 'check', 'v'],
                ['check', 'answer', 'v'], ['data', 'answer', 'right'], ['model', 'backup'], ['backup', 'check', 'vh'],
            ],
        },
        text: 'Your question first passes safety checks and fair-use limits. Then code picks one of two paths. If my data has the exact answer, it is sent straight away. If not, the assistant searches my content by keywords and by meaning, and an AI model writes an answer from the pieces it found. Groq and Gemini are the two models: if the first can’t answer, the other one does. Code compares the numbers and tool names with my content, and you get the answer with links.',
    },
    caption: 'Dashed arrows: used only when the first model can’t answer. Most answers are checked right after they are written.',
    shows: 'Code answers what it can from my data, and AI writes only the rest.',
    points: [
        'Counts, prices and dates come from code, so a model can’t invent them.',
        'No vector database: all my content fits in one searchable file.',
        'Slow database starts once broke the chat; connecting now has its own time limit.',
    ],
}

export const booking: Chapter = {
    id: 'booking',
    title: 'How booking stays safe',
    diagram: {
        key: 'order',
        dashed: ['again-price'],
        flow: [['signin', 'details', 'price', 'order', 'razorpay', 'verify', 'done'], ['again', 'price', 'order']],
        nodes: {
            signin: [0, 1, 'Sign in', 'Google'],
            details: [1, 1, 'Details', 'your form'],
            again: [2, 0, 'Pay again', 'click, refresh'],
            price: [2, 1, 'Set the price', 'server'],
            order: [3, 1, 'One unpaid order', 'reuse or create'],
            razorpay: [3, 2, 'Razorpay', 'you pay'],
            verify: [2, 2, 'Verify', 'server'],
            done: [1, 2, 'Confirmed', 'booking, receipt'],
        },
        edges: [
            ['signin', 'details'], ['details', 'price'], ['again', 'price', 'v'], ['price', 'order'],
            ['order', 'razorpay', 'v'], ['razorpay', 'verify'], ['verify', 'done'],
        ],
        narrow: {
            places: { signin: [0, 0], details: [0, 1], price: [0, 2], again: [1, 2], order: [0, 3], razorpay: [0, 4], verify: [0, 5], done: [0, 6] },
            edges: [
                ['signin', 'details', 'v'], ['details', 'price', 'v'], ['again', 'price'], ['price', 'order', 'v'],
                ['order', 'razorpay', 'v'], ['razorpay', 'verify', 'v'], ['verify', 'done', 'v'],
            ],
        },
        text: 'You sign in with Google and fill in your details. My server sets the price from its own list. It then reopens your unpaid order for that service, or creates one if there is none. You pay in Razorpay’s window. My server verifies the payment with Razorpay, and only then confirms the booking and makes the receipt. If you press Pay again or refresh first, you reach the same unpaid order. After you have paid, booking again starts a new order.',
    },
    caption: 'Dashed arrow: a second click or a refresh. It ends at the same unpaid order.',
    shows: 'Clicking Pay twice or refreshing reopens the same unpaid order, so you aren’t charged twice for it.',
    points: [
        'The database allows one unpaid order per person and service.',
        'The price and the proof of payment never come from the browser.',
        'Six clicks at once made six orders in a test; now they make one.',
    ],
}

export const chapters = [system, chat, booking] as const

export const tested = {
    id: 'tested',
    title: 'Tested',
    numbers: [
        { count: counts.chat, label: 'chat tests' },
        { count: counts.payment, label: 'payment tests' },
        { count: counts.pages, label: 'pages checked in every build' },
    ],
    note: `All passing on ${counts.date}.`,
}

// ── More technical details ───────────────────────────────────────────────────

type Point = { title: string; text: string }

export const build = {
    id: 'build',
    title: 'How a page is built and deployed',
    intro: 'I write content once, as data. The build turns it into pages, a sitemap and files that AI tools can read.',
    steps: [
        { id: 'edit', name: 'I edit my data', text: 'Projects, posts, services and the assistant’s knowledge are files in the code.' },
        { id: 'index', name: 'I update the search index', text: 'A command cuts the content into small pieces and adds embeddings, so the assistant can search by meaning.', fail: { when: 'I forget', then: 'The build stops, so the assistant can’t go live with old facts.' } },
        { id: 'guard', name: 'The build checks the data', text: 'Shown prices must equal checkout prices, and share images must match their pages.', fail: { when: 'Something differs', then: 'The build stops.' } },
        { id: 'files', name: 'It writes the AI files', text: 'Every public page is rendered once. Its text goes into the files for AI tools and dates the sitemap.' },
        { id: 'pages', name: 'It prerenders each page', text: 'Vite bundles the app. Then every public page is saved as HTML with its own title, text and links, plus a Markdown copy.' },
        { id: 'final', name: 'It checks the result', text: 'Each page in the sitemap is checked for its title, address, share image and structured data. GitHub runs the same build and the tests.', fail: { when: 'A check fails', then: 'The build stops with the reason.' } },
        { id: 'deploy', name: 'It goes live', text: 'Vercel serves the pages and functions. The API is deployed separately on Render.' },
    ],
}

export const nextUp: readonly Point[] = [
    { title: 'Keep my facts fresh automatically', text: 'I still update the assistant’s knowledge by hand. I want it to pick up changes from GitHub.' },
    { title: 'A smarter source check', text: 'Today it compares numbers and names. It can miss a sentence that repeats a source in the wrong way.' },
    { title: 'More test questions', text: 'I already score the assistant on a fixed set of questions. I want more of them for each project.' },
]

/** The study as pieces the assistant can find and link to (lib/chat/corpus.js). */
export function studyPieces(): { id: string; title: string; text: string }[] {
    return [
        { id: 'why', title: 'Why I built it', text: [...why, ...parts.map(({ title, text }) => `${title}: ${text}.`)].join('\n') },
        ...chapters.map(({ id, title, shows, diagram, points }) => ({ id, title, text: [shows, diagram.text, ...points].join('\n') })),
        { id: tested.id, title: tested.title, text: `${tested.numbers.map(({ count, label }) => `${count} ${label}`).join(', ')}. ${tested.note}` },
        {
            id: 'details',
            title: 'More technical details',
            text: [
                `${build.title}. ${build.intro}`, ...build.steps.map(({ name, text }) => `${name}: ${text}`),
                'What I’d improve next:', ...nextUp.map(({ title, text }) => `${title}: ${text}`),
            ].join('\n'),
        },
    ]
}
