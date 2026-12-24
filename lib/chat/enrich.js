// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What goes with an answer besides its text (D-237): the known things it names,
// with their pages, and the buttons worth showing. All of it comes from the
// index records, never from the model, so a link can't be made up.

const MAX_ENTITIES = 14
const MAX_CARDS = 3
const EMAIL = 'gaurav.ky.work@gmail.com'

const short = (title) => title.split(/[:(]/)[0].trim()
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const tables = new WeakMap()
/** Every linkable name, longest first ("React.js" after "Real-Time Chat App"). */
function namesOf(records) {
    if (tables.has(records)) return tables.get(records)
    const rows = []
    const add = (names, item) => {
        for (const name of new Set(names)) if (name && name.length >= 3 && /[A-Z]/.test(name)) rows.push({ name, item })
    }
    for (const p of records.projects || []) {
        if (p.url) add([p.name, short(p.name), ...(p.aliases || []).filter((a) => a.length >= 5)], { key: p.group, type: 'project', url: p.url, title: short(p.name), line: p.line || '', github: p.github || '' })
    }
    for (const s of records.services || []) add([s.title], { key: s.group, type: 'service', url: s.url, title: s.title, line: s.priceLabel || '' })
    for (const a of records.articles || []) add([a.title, short(a.title)], { key: a.group, type: 'article', url: `/blog/${a.slug}`, title: short(a.title), line: a.excerpt ? a.excerpt.match(/^.*?[.!?](?=\s|$)/)?.[0] || a.excerpt : '' })
    for (const e of records.journey || []) if (short(e.title).length >= 6) add([e.title, short(e.title)], { key: `journey:${e.id}`, type: 'journey', url: `/journey#${e.id}`, title: short(e.title) })
    for (const name of records.skills || []) add([name], { key: `skill:${name}`, type: 'skill', url: `/projects?skill=${encodeURIComponent(name)}`, title: name })
    rows.sort((a, b) => b.name.length - a.name.length)
    tables.set(records, rows)
    return rows
}

/**
 * The known things an answer names, in reading order, once each:
 * [{ name, type, url, title, line? }]. `name` is the text as the answer writes
 * it, so the page can link its first mention. Text that is a link already is
 * left alone.
 */
export function namedEntities(records, answer) {
    if (!records) return []
    // Same length, so positions still match: links become blanks.
    let text = String(answer || '').replace(/\[[^\]\n]*\]\([^)\n]*\)/g, (m) => ' '.repeat(m.length))
    const found = new Map()
    for (const { name, item } of namesOf(records)) {
        const re = new RegExp(`(?<![\\p{L}\\p{N}/.@-])${escapeRe(name)}(?![\\p{L}\\p{N}@]|\\.\\p{L}|-\\p{L})`, 'gu')
        text = text.replace(re, (match, at) => {
            const seen = found.get(item.key)
            if (!seen || at < seen.at) found.set(item.key, { at, name: match, item })
            return ' '.repeat(match.length) // a longer name wins over a word inside it
        })
    }
    return [...found.values()].sort((a, b) => a.at - b.at).slice(0, MAX_ENTITIES).map(({ name, item }) => ({
        name, type: item.type, url: item.url, title: item.title, ...(item.line ? { line: item.line } : {}),
    }))
}

/** Preview cards: only when the answer is about one to three things. */
export function cardsOf(entities) {
    const items = entities.filter((e) => ['project', 'service', 'article'].includes(e.type) && e.line)
    return items.length <= MAX_CARDS ? items.map(({ title, line, url, type }) => ({ title, line, url, type })) : []
}

const ACTIONS = {
    email: { kind: 'email', label: 'Email', url: `mailto:${EMAIL}` },
    book: { kind: 'book', label: 'Book a service', url: '/booknow' },
    resume: { kind: 'resume', label: 'Resume', url: '/resume.pdf' },
}
const BOOKING = /^(service:|overview:services|help:(booking|payment$|prices|delivery|build-for-me|account))/
const HIRING = /^(hire:|help:resume|about:status)/
const ASKS_HIRING = /\b(hire|hiring|recruit\w*|interview|job|internships?|role|availab\w*|resume|cv|join (our|my|us)|opening|position)\b/i

/**
 * The useful next step, if there is one: at most three buttons. `lead` is the
 * id of the record the answer came from first; `subjects` are the projects the
 * question was about.
 */
export function actionsFor({ records, op, mode, intent, question, lead = '', subjects = [], unavailable = false }) {
    if (unavailable) return [ACTIONS.email]
    if (op === 'contact') return [ACTIONS.email, ACTIONS.resume]
    if (!['answer', 'structured', 'fact'].includes(op) || !['question'].includes(intent)) return []
    const project = subjects.length === 1 ? (records?.projects || []).find((p) => p.group === subjects[0]) : null
    if (project && !['evaluate', 'interview'].includes(mode)) {
        return [
            ...(project.onSite && project.url ? [{ kind: 'project', label: 'View project', url: project.url }] : []),
            ...(project.github ? [{ kind: 'github', label: 'GitHub', url: project.github }] : []),
        ]
    }
    if (String(lead).startsWith('help:refund') || String(lead).startsWith('help:payment-problem') || lead === 'help:reschedule') return [ACTIONS.email]
    if (BOOKING.test(lead) || subjects.some((s) => String(s).startsWith('service:'))) return [ACTIONS.book, ACTIONS.email]
    if (HIRING.test(lead) && (mode === 'interview' || ASKS_HIRING.test(question))) return [ACTIONS.resume, ACTIONS.email]
    return []
}
