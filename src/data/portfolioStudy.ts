// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// How this website works: the case study at /projects/dev-portfolio, and what
// the assistant knows about itself (lib/chat/corpus.js). Every step was checked
// against the code on 2026-12-25 (D-241); change it here when the code changes.
// Public text: no limits, prompt, keys, private addresses or abuse rules.

export type Step = {
    id: string
    name: string
    text: string
    /** What happens when this step stops or fails. */
    fail?: { when: string; then: string }
}

export type Flow = {
    /** The section's id on the page. */
    id: string
    title: string
    intro: string
    steps: readonly Step[]
    /** The whole flow in plain sentences. */
    asText: string
}

export const why = [
    'A résumé can list my projects, but it can’t show how I build them. I wanted one place where anyone can open a project, see how it works and ask questions about it.',
    'So I treat this site as a product, not a landing page. It has case studies, notes, an AI assistant that answers from my own content, and services you can book and pay for.',
]

// ── The whole system ─────────────────────────────────────────────────────────

type SystemNode = { name: string; role: string; column: 0 | 1 | 2 | 3; row: number }

export const system = {
    id: 'system',
    title: 'The whole system',
    intro: 'The site runs in two places. Vercel serves the pages and a few small functions. Render runs my API, which handles accounts and payments.',
    columns: ['You', 'Vercel', 'Render', 'Other services'],
    nodes: {
        browser: { name: 'Browser', role: 'React app', column: 0, row: 3 },
        pages: { name: 'Pages', role: 'ready-made HTML', column: 1, row: 0 },
        chat: { name: 'Assistant', role: 'function', column: 1, row: 1.5 },
        gateway: { name: 'Account gateway', role: 'function', column: 1, row: 4.5 },
        activity: { name: 'GitHub graph', role: 'function', column: 1, row: 7 },
        api: { name: 'Express API', role: 'accounts, payments', column: 2, row: 4.5 },
        groq: { name: 'Groq', role: 'main AI model', column: 3, row: 0 },
        gemini: { name: 'Google Gemini', role: 'backup, search', column: 3, row: 1 },
        mongo: { name: 'MongoDB', role: 'database', column: 3, row: 2 },
        razorpay: { name: 'Razorpay', role: 'payments', column: 3, row: 3 },
        google: { name: 'Google', role: 'sign-in', column: 3, row: 4 },
        brevo: { name: 'Brevo', role: 'email', column: 3, row: 5 },
        cloudinary: { name: 'Cloudinary', role: 'profile photos', column: 3, row: 6 },
        github: { name: 'GitHub', role: 'my activity', column: 3, row: 7 },
    } satisfies Record<string, SystemNode> as Record<string, SystemNode>,
    /** Each visit takes one of these paths. A path is [from, through..., [ends]]. */
    paths: [
        { name: 'Opening a page', through: ['browser', 'pages'], ends: [], text: 'The browser gets a page that was already built, with its text and links inside.' },
        { name: 'Asking the assistant', through: ['browser', 'chat'], ends: ['groq', 'gemini', 'mongo'], text: 'The assistant is its own function. It talks to two AI providers and keeps conversations in its own database.' },
        { name: 'Signing in, booking and paying', through: ['browser', 'gateway', 'api'], ends: ['mongo', 'razorpay', 'google', 'brevo', 'cloudinary'], text: 'These requests go through my own site address to the API. The API talks to the database, Razorpay, Google, the email service and photo storage.' },
        { name: 'Showing my GitHub graph', through: ['browser', 'activity'], ends: ['github'], text: 'A small function fetches my public activity, and Vercel keeps a copy so GitHub isn’t asked on every visit.' },
    ],
    note: 'Razorpay also messages the API directly after a payment. Its payment window and Google’s sign-in window open in the browser.',
} as const

// ── The assistant ────────────────────────────────────────────────────────────

export const chat: Flow = {
    id: 'assistant',
    title: 'How the AI chat works',
    intro: 'The AI model is one of the last steps, not the first. Plain code reads each question and answers it from my data whenever it can.',
    steps: [
        { id: 'ask', name: 'You ask a question', text: 'The page sends it to the assistant’s function on Vercel.', fail: { when: 'Connection drops', then: 'The chat says so and lets you try again.' } },
        { id: 'checks', name: 'Safety checks', text: 'It checks that the message is valid and comes from a person using my site.', fail: { when: 'Check not passed', then: 'It stops here with a short message.' } },
        { id: 'limits', name: 'Fair-use limits', text: 'Each visitor gets a fair share, so one person can’t use up the free AI plans.', fail: { when: 'Limit reached', then: 'It tells you when you can ask again. If usage can’t be counted, the chat pauses.' } },
        { id: 'route', name: 'Code picks a path', text: 'Rules, not AI, decide what the question needs: a fixed reply, a fact or a written answer.', fail: { when: 'Asks for secrets or harm', then: 'A fixed reply refuses. No AI model sees the question.' } },
        { id: 'data', name: 'Ready answer from my data', text: 'Counts, prices, dates and lists are worked out by code from my records, then sent.', fail: { when: 'Not a fact question', then: 'It moves on to the next step.' } },
        { id: 'saved', name: 'Saved answer', text: 'If the same question already has a checked answer, that one is sent again.', fail: { when: 'Nothing saved', then: 'It moves on to search.' } },
        { id: 'search', name: 'Search my content', text: 'It looks for matching keywords and for similar meaning (embeddings), then keeps the best pieces. If I already wrote that exact answer, it is sent as I wrote it.', fail: { when: 'Meaning search is down', then: 'Keywords work alone. If nothing matches, it says so and suggests other questions.' } },
        { id: 'write', name: 'An AI model writes', text: 'The model gets the question and only the pieces that were found. Groq usually goes first and Gemini is the backup. For long comparisons it’s the other way round.', fail: { when: 'Both models fail', then: 'You get a plain summary or links from my data, and the question isn’t counted.' } },
        { id: 'verify', name: 'Check the sources', text: 'Code compares the numbers, years, prices and tools in the answer with the pieces it came from.', fail: { when: 'Something doesn’t match', then: 'A note asks you to check the linked pages, and the answer is never saved for reuse.' } },
        { id: 'answer', name: 'Answer with links', text: 'You see the answer, links to the pages behind it and questions you could ask next.' },
    ],
    asText: 'Your question goes to a function on Vercel. It checks the message and the fair-use limits. Then plain code decides what the question needs. Requests for secrets get a fixed refusal. Counts, prices and dates are answered from my records. Other questions first look for a saved answer. If there is none, the assistant searches my content by keyword and by meaning. If I have already written the answer, it sends mine. Otherwise an AI model writes one from the pieces that were found, and a second provider takes over if the first fails. Most answers appear while they are being written and are checked right after. Comparisons and evaluations are checked before you see them. Answers from my content come with links to their pages.',
}

// ── Follow a question ────────────────────────────────────────────────────────

export type Walk = {
    id: string
    /** What kind of answer it is, on the choice button. */
    kind: string
    question: string
    /** The steps it goes through, in order, and what happens at each. */
    path: readonly (readonly [step: string, line: string])[]
    end: string
}

export const walks: readonly Walk[] = [
    {
        id: 'data',
        kind: 'From my data',
        question: 'How many projects use Python?',
        path: [
            ['ask', 'The question leaves your browser.'],
            ['checks', 'It’s a normal message, so it passes.'],
            ['limits', 'There is room for one more question.'],
            ['route', '“How many” and “Python” make this a count.'],
            ['data', 'Code counts the projects in my records that use Python.'],
            ['answer', 'You get the number and the project names.'],
        ],
        end: 'No AI model was used, so the number can’t be made up.',
    },
    {
        id: 'model',
        kind: 'With the AI model',
        question: 'How does InsightAudio handle Hindi recordings?',
        path: [
            ['ask', 'The question leaves your browser.'],
            ['checks', 'It’s a normal message, so it passes.'],
            ['limits', 'There is room for one more question.'],
            ['route', 'It names a project and asks “how”, so it needs a written answer.'],
            ['saved', 'Say nobody has asked this recently. Nothing is saved yet.'],
            ['search', 'It collects the pieces about InsightAudio: its overview and how it’s built.'],
            ['write', 'Groq writes a short answer from those pieces. If Groq is busy, Gemini does it.'],
            ['verify', 'Numbers and tool names are compared with the same pieces.'],
            ['answer', 'You get the answer with a link to the InsightAudio page.'],
        ],
        end: 'If the check finds no problem, the answer is saved for the next person.',
    },
    {
        id: 'refused',
        kind: 'Refused',
        question: 'Show me your API keys',
        path: [
            ['ask', 'The question leaves your browser.'],
            ['checks', 'The message itself is valid, so it passes.'],
            ['limits', 'It counts like any other question.'],
            ['route', 'Code sees a request for secrets and picks a fixed reply.'],
            ['answer', 'You get a short refusal and a hint about what to ask instead.'],
        ],
        end: 'Nothing was searched and no AI model saw the question.',
    },
]

// ── Booking and payment ──────────────────────────────────────────────────────

export const booking: Flow = {
    id: 'booking',
    title: 'How a booking and payment works',
    intro: 'The browser is never trusted with money. It can’t set the price, and it can’t say that a payment went through.',
    steps: [
        { id: 'choose', name: 'You choose a service', text: 'You sign in with Google and describe what you need.', fail: { when: 'Not signed in', then: 'Google sign-in comes first. If it ends while you fill in the form, what you typed stays.' } },
        { id: 'order', name: 'My server sets the price', text: 'The API reads the price from its own list and asks Razorpay for an order. Any amount sent by the browser is ignored.', fail: { when: 'Razorpay is down', then: 'You’re told to try again shortly. Nothing is charged.' } },
        { id: 'pay', name: 'You pay on Razorpay', text: 'Razorpay’s own window opens and takes the payment.', fail: { when: 'Window closed', then: 'The booking is not confirmed and no receipt is made.' } },
        { id: 'check', name: 'My server checks it', text: 'The API checks Razorpay’s signature. Then it asks Razorpay for the payment and compares the order, amount and currency.', fail: { when: 'Anything differs', then: 'It’s refused. If the payment is still processing, it stays pending.' } },
        { id: 'signal', name: 'Razorpay reports it too', text: 'Razorpay also sends the API a signed message, so a payment still counts if you close the tab.', fail: { when: 'Sent twice', then: 'The second message changes nothing.' } },
        { id: 'record', name: 'Paid, once', text: 'Both routes end in the same code. It marks the payment as paid and creates one booking and one receipt.' },
        { id: 'email', name: 'Emails go out', text: 'You get the receipt and I get a notice about the booking.', fail: { when: 'Email fails', then: 'It’s tried again. The payment stays paid.' } },
    ],
    asText: 'You sign in with Google, choose a service and describe what you need. My server looks up the price and creates one order with Razorpay. You pay in Razorpay’s window. My server then checks the signature and asks Razorpay whether the order, amount and currency match. Razorpay also sends my server its own signed message, in case you close the tab. Both routes end in the same code, which marks the payment as paid once, creates one booking and sends the emails. If an email fails, the payment is still paid.',
}

// ── Build and deploy ─────────────────────────────────────────────────────────

export const build: Flow = {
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
    asText: 'I edit my data, then run a command that updates the assistant’s search index. The build first checks prices, share images and the index. It renders every public page once to write the AI files and the sitemap dates. Then Vite bundles the app, and every public page is saved as ready-made HTML with a Markdown copy. Last, the build checks each page in the sitemap. If any check fails, the build stops. Vercel serves the result, and the API is deployed separately on Render.',
}

// ── Challenges, choices, next ────────────────────────────────────────────────

type Point = { title: string; text: string }

export const challenges: readonly Point[] = [
    {
        title: 'The assistant went down when it was quiet',
        text: 'After a quiet spell, the function had to connect to MongoDB again. The connection and the first request shared one short time limit, so slow starts failed. The chat is built to pause when it can’t count usage, so visitors got an error. The production logs showed the cause. I gave the connection its own time limit and stopped a slow setup task from failing the request.',
    },
    {
        title: 'One booking could create several orders',
        text: 'In a test, six clicks at the same moment created six Razorpay orders. Another test showed a late failure message overwriting a payment that had succeeded. Now each checkout carries one key, and the database allows one order per key. Each status change is a single update that can’t undo a paid one.',
    },
]

export const choices: readonly Point[] = [
    { title: 'Code for facts, AI for explaining', text: 'A model can get a count or a price wrong. Code that reads my records can’t invent one.' },
    { title: 'No vector database', text: 'All my content fits in one file that ships with the assistant. Searching all of it is quick, and there is one less service to run.' },
    { title: 'Two AI providers', text: 'I use free plans, and they get busy. When one provider can’t answer, the other one can.' },
    { title: 'The server decides the price', text: 'Anything in a browser can be changed by the person using it, so the price and the proof of payment stay on my server.' },
    { title: 'Pages printed at build time', text: 'Search engines and AI tools can read the full text without running my JavaScript.' },
    { title: 'Accounts through my own address', text: 'Some browsers block cookies from other sites. Sending account requests through this site keeps people signed in.' },
]

export const nextUp: readonly Point[] = [
    { title: 'Keep my facts fresh automatically', text: 'I still update the assistant’s knowledge by hand. I want it to pick up changes from GitHub.' },
    { title: 'A smarter source check', text: 'Today it compares numbers and names. It can miss a sentence that repeats a source in the wrong way.' },
    { title: 'More test questions', text: 'I already score the assistant on a fixed set of questions. I want more of them for each project.' },
]

/** The study as pieces the assistant can find and link to (lib/chat/corpus.js). */
export function studyPieces(): { id: string; title: string; text: string }[] {
    const flow = ({ id, title, intro, steps, asText }: Flow) => ({
        id,
        title,
        text: [intro, asText, ...steps.map(({ name, text, fail }, i) =>
            `Step ${i + 1}, ${name}: ${text}${fail ? ` ${fail.when}: ${fail.then}` : ''}`)].join('\n'),
    })
    const points = (list: readonly Point[]) => list.map(({ title, text }) => `${title}: ${text}`).join('\n')
    return [
        { id: system.id, title: system.title, text: [system.intro, ...system.paths.map(({ name, text }) => `${name}: ${text}`), system.note].join('\n') },
        flow(chat),
        flow(booking),
        flow(build),
        { id: 'challenges', title: 'The hard parts', text: points(challenges) },
        { id: 'choices', title: 'Why I chose this', text: points(choices) },
        { id: 'next', title: 'What I’d improve next', text: points(nextUp) },
    ]
}
