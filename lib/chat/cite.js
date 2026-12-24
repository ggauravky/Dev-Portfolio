// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Citation checking (D-113). The model marks facts with the number of the
// <source> they came from ("[2]", "[1, 3]"). After the answer has streamed:
// - markers pointing at no source are dropped (the client hides them)
// - the "From" links become the sources actually cited, in order
// - each sentence is checked against the sources it cites (or, without a
//   marker, against all of them): every number, year and price must appear in
//   that evidence; a sentence naming one project must not give it a technology
//   that the project's own sources never mention
//
// This is a lexical check, not proof: it catches a wrong price, a made-up
// count or a stack moved from one project to another, but not a claim that
// rephrases evidence wrongly. Flags are logged and the client shows a short
// note asking the visitor to check the linked pages. No extra model call.

const MARKER = /\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?!\()/g
const TECH = /\b(react|next\.?js|vue|angular|svelte|node\.?js|express|nestjs|django|flask|fastapi|spring|laravel|mongodb|mongoose|postgres(?:ql)?|mysql|sqlite|prisma|redis|firebase|supabase|neon|graphql|socket\.io|websockets?|docker|kubernetes|aws|gcp|azure|vercel|render|netlify|tailwind|redux|typescript|stripe|razorpay|clerk|jwt|oauth|tensorflow|pytorch|scikit-learn|opencv|langchain|openai|gemini|whisper|chromadb)\b/gi

const STATUS_CLAIM = /\b(is|are|was|been|now)\s+(live|deployed|launched|in production|production[- ]ready)\b/i
const USERS_CLAIM = /\bused by\b|\b(thousands|hundreds|millions) of (users|people|customers|students)\b|\b\d[\d,]*\+?\s+(users|customers|downloads)\b/i
const NEGATED_STATUS = /\b(not|no|never|isn'?t|doesn'?t|don'?t|unverified|unconfirmed)\b/i
// A live link or an explicit deployment statement; a repository link is not one,
// nor "No live demo link is recorded".
const STATUS_EVIDENCE = /live demo link: https?:\/\/|\b(deployed|deployment|launched|in production|production[- ]ready)\b|(vercel\.app|netlify\.app|onrender\.com|streamlit\.app)/i
const USERS_EVIDENCE = /\bused by\b|\b\d[\d,]*\+?\s+(users|customers|downloads)\b/i

/**
 * A structured answer explained by a model (D-134): every project it names
 * must be one the computed result allows. Returns the names that aren't.
 */
export function namesOutsideResult(answer, allowed, projects = []) {
    const lower = ` ${fold(answer).replace(/[^a-z0-9 ]+/g, ' ')} `
    const ok = new Set(allowed.map((n) => fold(n).replace(/[^a-z0-9 ]+/g, ' ').trim()))
    const allowedGroups = new Set(projects.filter((p) => [...ok].some((n) => n.includes(p.name.trim()) || p.name.trim().includes(n))).map((p) => p.group))
    return [...new Set(projects.filter((p) => lower.includes(p.name) && !allowedGroups.has(p.group)).map((p) => p.name.trim()))]
}

// Commas are kept: "3,000" must stay one number when facts are compared.
const fold = (text) => String(text || '').toLowerCase().replace(/[‐-―]/g, '-').replace(/\s+/g, ' ')

/** "[1, 3]" positions in the answer → numbers. */
export function citedNumbers(answer) {
    const numbers = []
    for (const m of String(answer || '').matchAll(MARKER)) for (const n of m[1].split(',')) numbers.push(Number(n.trim()))
    return numbers
}

/** Facts that must appear in the evidence: numbers (prices, years, counts). */
// A count written in words ("five public projects", stabilization F11) is a
// number fact too: it must appear in the evidence as a word or a digit.
const NUMBER_WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20 }
const COUNTED = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\s+(?:[a-z-]+\s+){0,2}(projects|repositories|repos|apps|applications|internships|hackathons|clients|users|customers|certifications|services|awards)\b/gi
const SINGLE_DIGIT = /\b([2-9])\s+(?:[a-z-]+\s+){0,2}(projects|repositories|repos|apps|applications|internships|hackathons|clients|users|customers|certifications|services|awards)\b/gi

function factsOf(sentence) {
    const facts = []
    const text = sentence.replace(MARKER, ' ')
    for (const m of text.matchAll(/(?:₹|inr\s*|rs\.?\s*)?\d[\d,]*(?:\.\d+)?\+?/gi)) {
        const digits = m[0].replace(/[^\d.]/g, '')
        if (digits.length >= 2) facts.push(digits.replace(/\.$/, ''))
    }
    for (const m of text.matchAll(COUNTED)) facts.push(String(NUMBER_WORDS[m[1].toLowerCase()]))
    for (const m of text.matchAll(SINGLE_DIGIT)) facts.push(m[1])
    return facts
}

// ── Prices and quantities ("₹5", "7 days", "48 hours") ─────────────────────
// Small numbers matter most when they are a price or a promise, so these are
// compared together with their unit: "7 days" needs a source that says 7 days,
// not just a 7 somewhere. A range gives both ends ("3-5 days" is 3 and 5 days).
const UNITS = { minute: 'minute', min: 'minute', hour: 'hour', hr: 'hour', day: 'day', week: 'week', month: 'month', year: 'year', yr: 'year', '%': '%', percent: '%' }
const N = `(\\d[\\d,]*(?:\\.\\d+)?|one|${Object.keys(NUMBER_WORDS).join('|')})`
const QUANTITY = new RegExp(`(?<![\\d.,])${N}(?:\\s*(?:-|to|or)\\s*${N})?\\+?[\\s-]*(%|percent\\b|minutes?\\b|mins?\\b|hours?\\b|hrs?\\b|(?:working |business )?days?\\b|weeks?\\b|months?\\b|years?\\b|yrs?\\b)`, 'gi')
const MONEY = /(?:₹|\binr|\brs\.?|\$|\busd)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:rupees|rs\b|inr\b)/gi
const plainNumber = (raw) => (raw.toLowerCase() === 'one' ? '1' : String(NUMBER_WORDS[raw.toLowerCase()] ?? raw.replace(/,/g, '').replace(/\.0+$/, '')))

export function quantitiesOf(text) {
    const out = new Set()
    const source = fold(text).replace(MARKER, ' ')
    for (const m of source.matchAll(QUANTITY)) {
        const word = m[3].toLowerCase().replace(/^(working|business) /, '')
        const unit = UNITS[word] || UNITS[word.replace(/s$/, '')]
        for (const raw of [m[1], m[2]].filter(Boolean)) {
            const n = plainNumber(raw)
            out.add(`${n} ${unit}`)
            // 48 hours and 2 days are the same promise.
            if (unit === 'hour' && Number(n) % 24 === 0) out.add(`${Number(n) / 24} day`)
            if (unit === 'day') out.add(`${Number(n) * 24} hour`)
        }
    }
    for (const m of source.matchAll(MONEY)) out.add(`₹${plainNumber(m[1] || m[2])}`)
    return out
}

/** Prices and quantities a text states that the evidence does not. */
export function wrongQuantities(text, evidence) {
    const known = quantitiesOf(evidence)
    // The evidence also writes prices bare ("INR" columns, "from 1499").
    const bare = new Set([...fold(evidence).matchAll(/\d[\d,]*/g)].map((m) => m[0].replace(/,/g, '')))
    return [...quantitiesOf(text)].filter((q) => {
        if (known.has(q)) return false
        if (q.startsWith('₹')) return Number(q.slice(1)) < 100 || !bare.has(q.slice(1))
        // The other name of a promise already found ("2 day" beside "48 hour").
        const [n, unit] = q.split(' ')
        return !(unit === 'hour' && known.has(`${Number(n) / 24} day`)) && !(unit === 'day' && known.has(`${Number(n) * 24} hour`))
    })
}

/** Every number the evidence states, as digits (words too: "five" → "5"). */
function knownNumbers(evidence) {
    const known = new Set(factsOf(evidence))
    for (const m of evidence.matchAll(/\b\d+\b/g)) known.add(m[0])
    for (const [word, n] of Object.entries(NUMBER_WORDS)) if (new RegExp(`\\b${word}\\b`, 'i').test(evidence)) known.add(String(n))
    return known
}

/**
 * Check an answer against the chunks the model saw (in prompt order, so
 * source n is chunks[n - 1]). `projects`: [{ group, name }] the corpus knows
 * (index.names), used to spot a sentence about one project.
 * Returns { cited: chunk[], valid: { n: chunk }, flags: [{ type, text }] }.
 */
export function validateCitations(answer, chunks, projects = []) {
    const text = String(answer || '')
    const valid = {}
    const order = []
    for (const n of citedNumbers(text)) {
        const chunk = chunks[n - 1]
        if (!chunk) continue
        valid[n] = chunk
        if (!order.includes(chunk)) order.push(chunk)
    }
    const allEvidence = fold(chunks.map((c) => `${c.title} ${c.text}`).join(' '))
    const flags = []
    const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 4)
    for (const sentence of sentences) {
        const refs = citedNumbers(sentence).map((n) => chunks[n - 1]).filter(Boolean)
        const evidence = refs.length ? fold(refs.map((c) => `${c.title} ${c.text}`).join(' ')) : allEvidence
        // Whole numbers, not substrings: "999" is not in "3999".
        const known = knownNumbers(evidence)
        for (const fact of factsOf(sentence)) {
            if (!known.has(fact)) flags.push({ type: 'number-not-in-source', text: sentence.slice(0, 160) })
        }
        if (wrongQuantities(sentence, evidence).length) flags.push({ type: 'number-not-in-source', text: sentence.slice(0, 160) })
        // One project named in the sentence: its technologies must be in its own sources.
        const lower = ` ${fold(sentence).replace(/[^a-z0-9 ]+/g, ' ')} `
        const named = [...new Set(projects.filter((p) => lower.includes(p.name)).map((p) => p.group))]
        if (named.length === 1) {
            const own = fold(chunks.filter((c) => c.group === named[0] || c.entityGroup === named[0]).map((c) => `${c.text} ${c.status || ''}`).join(' '))
            if (own) {
                for (const m of sentence.matchAll(TECH)) {
                    const tech = m[0].toLowerCase().replace(/\.js$/, '').replace(/\./g, '')
                    if (!own.replace(/\./g, '').includes(tech)) flags.push({ type: 'tech-not-in-project-source', text: sentence.slice(0, 160) })
                }
                // "X is live / deployed / in production / used by …" needs a source that says so (D-134).
                const bare = own.replace(/no live demo link is recorded\.?/g, ' ')
                if (STATUS_CLAIM.test(sentence) && !NEGATED_STATUS.test(sentence) && !STATUS_EVIDENCE.test(bare)) {
                    flags.push({ type: 'status-not-in-source', text: sentence.slice(0, 160) })
                }
                // Users, customers, downloads: the records publish none, so a claim needs one that does.
                if (USERS_CLAIM.test(sentence) && !NEGATED_STATUS.test(sentence) && !USERS_EVIDENCE.test(bare)) {
                    flags.push({ type: 'usage-not-in-source', text: sentence.slice(0, 160) })
                }
            }
        }
    }
    // One flag per sentence and type is enough.
    const seen = new Set()
    return {
        cited: order,
        valid,
        flags: flags.filter((f) => !seen.has(`${f.type}|${f.text}`) && seen.add(`${f.type}|${f.text}`)),
    }
}
