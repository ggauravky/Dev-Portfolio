// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Exact facts (Chatbot V4, D-170). Questions whose answer is a recorded fact
// about one subject (a project, an article or a service) are answered here,
// in code, from the structured records (lib/chat/records.js), never by a
// model: who is on a project's team and their listed roles, an article's
// author, dates, outline, references, figures and tables, a service's price,
// deliverables and timeline, a project's stack, status and links.
//
// The subject is resolved with explicit confidence, highest first:
//   1. named in the message (project, article or service; or a team member
//      by name, which selects the projects that list them)
//   2. "this" / "here": the page or the "Ask about" selection (the client
//      sends one path for both; pageContext.js validates it)
//   3. the conversation's active subject (the newest recent turn that had one)
//   4. the page, when nothing else points anywhere
// An older subject never leaks into a new one: a turn about something else
// (a general question) ends the active subject, and a different page wins over
// a subject set on another page.
//
// Detection is a small vocabulary with typo tolerance (fuzzy.js), not a
// growing list of whole-sentence regexes. English, Hinglish and the common
// Hindi words are covered by the same table.

import { editDistance } from './fuzzy.js'
import { OWNER_NAME, STATUS_TEXT } from './records.js'
import { HERE, POINTING } from './pageContext.js'
import { PREVIOUS_TURN_MAX_AGE_MS } from './config.js'

// ── Normalising ─────────────────────────────────────────────────────────────

// Words worth fixing when misspelled ("contributers", "refrences", "auther").
const VOCAB = [
    'contributors', 'contributor', 'collaborators', 'collaborator', 'teammates', 'members', 'author', 'written',
    'references', 'sources', 'citations', 'figure', 'diagram', 'table', 'published', 'updated', 'deployed',
    'repository', 'github', 'price', 'pricing', 'deliverables', 'disclaimer', 'category', 'responsibility', 'responsible',
    'technologies', 'technology', 'stack', 'developers', 'developer', 'role',
]
const VOCAB_SET = new Set(VOCAB)

function fixToken(token) {
    if (token.length < 5 || VOCAB_SET.has(token)) return token
    let best = null
    for (const word of VOCAB) {
        if (Math.abs(word.length - token.length) > 2) continue
        const max = word.length >= 9 ? 2 : 1
        const d = editDistance(token, word, max)
        if (d <= max && (!best || d < best.d)) best = { word, d }
    }
    return best ? best.word : token
}

/** Lower case, no punctuation (apostrophes dropped: "khushi's" → "khushis"), typos fixed. */
export function foldFacts(text) {
    return String(text || '')
        .toLowerCase()
        .normalize('NFKC')
        .replace(/[’']s\b/g, ' s')
        .replace(/[^\p{L}\p{N}\s.]+/gu, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .map(fixToken)
        .join(' ')
}

const NUMBER_WORDS = { one: 1, first: 1, '1st': 1, two: 2, second: 2, '2nd': 2, three: 3, third: 3, '3rd': 3, four: 4, fourth: 4, '4th': 4, five: 5, fifth: 5, '5th': 5, six: 6, sixth: 6, '6th': 6, seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ten: 10, last: -1 }
const NUM = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|1st|2nd|3rd|4th|5th|6th|last)'
const numberOf = (raw) => (/^\d+$/.test(raw) ? Number(raw) : NUMBER_WORDS[raw] ?? null)

// ── What is asked ───────────────────────────────────────────────────────────
// [kind, pattern over foldFacts(text), subjects it applies to]
const P = 'project'
const A = 'article'
const S = 'service'
const KINDS = [
    ['figure', new RegExp(`\\b(figure|fig\\.?|diagram|image|photo|picture)\\s*(no\\.?\\s*)?${NUM}\\b|\\b${NUM}\\s+(figure|diagram|image)\\b`), [A]],
    ['table', new RegExp(`\\btable\\s*(no\\.?\\s*)?${NUM}\\b|\\b${NUM}\\s+table\\b`), [A]],
    ['role', /\b(roles?|responsibilit\w*|responsible for|contribution|what did (\w+ ){1,3}(do|handle|work on|build)|what was (\w+ ){1,3}(job|part)|kya kaam|kya kiya|ka kaam|ki role|ka role)\b/, [P]],
    ['team', /\b(contributors?|collaborators?|teammates?|team ?members?|members|developers|the team|whos? on the team|team|who (all )?(built|made|created|developed|coded|worked on|designed)|(built|made|created|developed) by|people behind|whose project|how many people|kis ?ne (banaya|bnaya)|kaun (kaun|log)|kisne)\b|किसने बनाया|टीम/, [P]],
    ['author', /\b(author|authors|wrote|written|writer|by whom|likha|likhi|lekhak)\b|किसने लिखा|लेखक/, [A]],
    ['references', /\b(sources|source list|references|citations|cited|cite|bibliograph\w*|further reading|reading list)\b|स्रोत/, [A]],
    ['date', /\b(when (was|is|did) .{0,50}?(published|written|posted|released|updated|come out)|publish(ed)? (date|on|when)|date|last updated|updated (on|when)|kab (likha|publish|aaya))\b/, [A]],
    ['outline', /\b(sections|outline|table of contents|toc|chapters|headings|structure of (the|this) (article|post))\b/, [A]],
    ['disclaimer', /\b(disclaimer|affiliated|endorsed|official (source|article))\b/, [A]],
    ['readTime', /\b(read(ing)? time|how long (is it|is this|to read|does it take to read)|minutes? (to|read))\b/, [A]],
    ['category', /\b(category|categories|tags|tagged)\b/, [A]],
    ['price', /\b(price|prices|pricing|cost|costs|charge|charges|fee|fees|rate|rates|kitna|kitne paise|budget|inr|rupees?|how much)\b|कितना|कीमत/, [S]],
    ['deliverables', /\b(deliverables?|what do i get|whats? included|what does (it|this|the) service include|includes?|what will i (get|receive))\b/, [S]],
    ['duration', /\b(how long|timeline|delivery (time|window)|duration|turnaround|how many days|kitne din)\b/, [S]],
    ['status', /\b(is (it|this|that|[\w.-]+( [\w.-]+){0,5}) (live|deployed|online|working|up|running|hosted|finished|complete|completed|done|still maintained)|live (demo|link|url|site|version)|status|deployed|hosted|kya (ye|yeh)? ?live)\b/, [P]],
    // A link to the project itself, not "a YouTube link" inside a question about how it works.
    ['links', /\b(github (link|url|repo|repository|page)?|repository|repo|source code|code link|demo link|live link|project link|links?( to| for| of)? (it|this|that|the (project|app|code|repo|demo))|where (is|can i (find|see|get)) (the )?(code|repo|demo|project))\b|^\s*(\w+\s+)?(links?|github|repo)\s*$/, [P]],
    ['stack', /\b(tech ?stack|stack|technolog(y|ies)|frameworks?|libraries|built (with|using|in)|made (with|using|in)|written in|tools used|languages used)\b/, [P]],
]

// Wanting an explanation, a summary or a comparison: a model answer (with the
// fact pinned into its evidence), not a fact card.
const EXPLAIN = /\b(explain|why|how (does|did|do|is|was|would)|what happens|describe|summar\w*|tldr|compare|comparison|versus|vs|difference|walk me through|elaborate|in detail|deep dive|analy[sz]e|critique|evaluate|samjhao|samjha|meaning|interpret|what does (it|this|that|figure \w+|table \w+) (show|mean|say|tell|illustrate|depict))\b|समझाओ/
// List questions over many things belong to the structured layer (structured.js).
const LIST = /\b(which|what|list|how many|all|every|any)\b.{0,40}\b(projects|articles|posts|services|blogs)\b/

/**
 * The fact a message asks for: { kind, n?, explain } or null.
 * `kinds` limits the result to kinds that fit a subject type.
 */
export function detectFact(text) {
    const folded = foldFacts(text)
    if (!folded || LIST.test(folded)) return null
    for (const [kind, re, applies] of KINDS) {
        const m = folded.match(re)
        if (!m) continue
        let n = null
        if (kind === 'figure' || kind === 'table') {
            const raw = m.slice(1).find((g) => g && numberOf(g) !== null)
            n = raw ? numberOf(raw) : null
        }
        return { kind, n, applies, explain: EXPLAIN.test(folded), folded }
    }
    return null
}

// ── People ──────────────────────────────────────────────────────────────────

/** Every person listed on any project team, by full name. */
function people(index) {
    const map = new Map()
    for (const p of index.records?.projects || []) {
        for (const m of p.team || []) {
            if (!map.has(m.name)) map.set(m.name, { name: m.name, projects: [] })
            map.get(m.name).projects.push({ group: p.group, role: m.role, url: m.url })
        }
    }
    return [...map.values()]
}

/**
 * Team members the text names: a full name, or a first name ("Khushi",
 * "Nikhil's"), typo-tolerant for names of 5+ letters. "Gaurav" is the owner.
 */
export function namedPeople(index, text) {
    const tokens = foldFacts(text).split(' ')
    const out = []
    for (const person of people(index)) {
        const parts = person.name.toLowerCase().split(/\s+/)
        const first = parts[0]
        const hit = tokens.some((t) => t === first || (first.length >= 5 && t.length >= 5 && editDistance(t, first, 1) <= 1))
        if (hit) out.push(person)
    }
    return out
}

// ── Subjects ────────────────────────────────────────────────────────────────

const COMMON_TITLE = new Set(['the', 'and', 'for', 'how', 'what', 'when', 'why', 'work', 'works', 'like', 'apps', 'app', 'simple', 'guide', 'design', 'system', 'designing', 'with', 'whole', 'country', 'clicks', 'once', 'at', 'is', 'to'])
const kindOfGroup = (group) => (String(group).startsWith('blog:') ? A : String(group).startsWith('service:') ? S : P)

/** Articles and services the text names (titles, short titles, slugs). */
export function namedOtherSubjects(index, text) {
    const folded = ` ${foldFacts(text)} `
    const out = []
    const articles = index.records?.articles || []
    // A word only one article's title has ("Uber", "MCP", "Tatkal") names it,
    // when the message also says article, post or blog.
    const titleWords = (a) => new Set(foldFacts(a.title.split(/[:(]/)[0]).split(' ').filter((w) => w.length >= 3 && !COMMON_TITLE.has(w)))
    const sayArticle = /\b(article|articles|post|blog|write ?up|guide)\b/.test(folded)
    for (const a of articles) {
        const short = foldFacts(a.title.split(/[:(]/)[0].trim())
        const names = [short, a.slug.replace(/-/g, ' ')].filter((n) => n.length >= 6)
        const own = [...titleWords(a)].filter((w) => !articles.some((b) => b !== a && titleWords(b).has(w)))
        if (names.some((n) => folded.includes(` ${n} `)) || (sayArticle && own.some((w) => folded.includes(` ${w} `)))) out.push(a.group)
    }
    for (const s of index.records?.services || []) {
        const title = s.title.toLowerCase()
        if (folded.includes(` ${title} service`) || folded.includes(` ${title} `) && /\bservice\b/.test(folded)) out.push(`service:${s.slug}`)
    }
    return out
}

/**
 * The subject of a fact question, or null. `named`: project groups the router
 * found by name. Returns { group, kind, how } (how: named | page | memory | person).
 */
export function resolveSubject({ index, question, named = [], page = null, turns = [], now = Date.now(), fact = null, persons = [] }) {
    const fits = (group) => !fact || fact.applies.includes(kindOfGroup(group))
    const explicit = [...named, ...namedOtherSubjects(index, question)].filter(fits)
    if (explicit.length === 1) return { group: explicit[0], kind: kindOfGroup(explicit[0]), how: 'named' }
    if (explicit.length > 1) return { group: explicit[0], groups: explicit, kind: kindOfGroup(explicit[0]), how: 'named' }
    if (page && HERE.test(question) && fits(page.group)) return { group: page.group, kind: page.kind === 'article' ? A : page.kind, how: 'page' }
    // The conversation's active subject: the newest of the last three recent
    // turns that had one. A turn in between with no subject (a general
    // question) ends it, so "Is it live?" after "Is he available?" is not
    // silently about the old project.
    const recent = [...turns].filter((t) => now - t.at <= PREVIOUS_TURN_MAX_AGE_MS).sort((a, b) => b.at - a.at).slice(0, 3)
    const newest = recent[0]
    const active = newest && (newest.entities || []).length === 1 ? newest : null
    const activeGroup = active?.entities?.[0]
    // A person named: their project, preferring the active one.
    if (persons.length) {
        const own = persons[0].projects.map((p) => p.group)
        if (activeGroup && own.includes(activeGroup)) return { group: activeGroup, kind: P, how: 'memory' }
        if (page && own.includes(page.group)) return { group: page.group, kind: P, how: 'page' }
        return { group: own[0], groups: own, kind: P, how: 'person' }
    }
    // On a page, only a subject set on that same page carries over: after
    // navigating, the page is the subject (D-156), and a fact the page can't
    // have ("Is it live?" on an article) is not silently about an old project.
    const onThisPage = (t) => !page || t?.page === page.group
    if (activeGroup && fits(activeGroup) && onThisPage(active)) return { group: activeGroup, kind: kindOfGroup(activeGroup), how: 'memory' }
    if (page && fits(page.group)) return { group: page.group, kind: page.kind === 'article' ? A : page.kind, how: 'page' }
    // "Is it live?" after an aside: an explicit pointer may reach back to the
    // last single subject of the recent turns; an elliptical "Contributors?"
    // may not (lower confidence: the caller answers normally or asks).
    if (POINTING.test(question)) {
        const back = recent.find((t) => (t.entities || []).length === 1 && fits(t.entities[0]) && onThisPage(t))
        if (back) return { group: back.entities[0], kind: kindOfGroup(back.entities[0]), how: 'memory' }
    }
    return null
}

// ── Answers ─────────────────────────────────────────────────────────────────

const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
// "Kanoon-Mate AI Legal Assistance Platform" → "Kanoon-Mate": the shortest
// alias the full name starts with, else the name up to ":" or "(".
const shortName = (name, aliases = []) => {
    const base = String(name || '').split(/\s*[:(]/)[0].trim()
    const prefix = aliases.filter((a) => a.length >= 4 && a.length < base.length && base.toLowerCase().startsWith(a.toLowerCase())).sort((a, b) => a.length - b.length)[0]
    return prefix || base
}
const list = (items) => items.map((x) => `- ${x}`).join('\n')
const personLine = (m) => `**${m.name}**${m.role ? `: ${m.role}` : ''}${m.url && m.name !== OWNER_NAME ? ` (portfolio: ${host(m.url) || m.url})` : ''}`
const fmtDate = (iso) => {
    if (!iso) return ''
    const d = new Date(`${iso}T00:00:00Z`)
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

const record = (index, group) => {
    const kind = kindOfGroup(group)
    if (kind === A) return (index.records?.articles || []).find((a) => a.group === group) || null
    if (kind === S) return (index.records?.services || []).find((s) => `service:${s.slug}` === group) || null
    return (index.records?.projects || []).find((p) => p.group === group) || null
}

/** Follow-ups that the records can answer, for a subject (V4 phase 7). */
export function factFollowUps(index, group, done = '', asked = []) {
    const r = record(index, group)
    if (!r) return []
    const kind = kindOfGroup(group)
    // [what it asks (a fact kind, or a topic), the question]
    let out
    if (kind === A) {
        const name = 'this article'
        out = [
            ['summary', `Summarize ${name}`],
            r.figures.length ? ['figure', `Explain Figure ${r.figures.length >= 2 ? 2 : 1}`] : null,
            r.references.length ? ['references', 'What sources does it cite?'] : null,
            r.tables.length ? ['table', 'What does Table 1 show?'] : null,
            ['author', 'Who wrote this article?'],
        ]
    } else if (kind === S) {
        out = [['price', 'What does this service cost?'], ['deliverables', 'What does this service include?'], ['duration', 'How long does this service take?']]
    } else {
        const name = shortName(r.name, r.aliases)
        out = [
            r.team?.length ? ['team', `Who worked on ${name}?`] : ['stack', `What is ${name} built with?`],
            ['explain', `How does ${name} work under the hood?`],
            r.live ? ['status', `Is ${name} live?`] : null,
            ['challenges', `What challenges came up building ${name}?`],
            r.github && !r.live ? ['links', `Where is the ${name} code?`] : null,
        ]
    }
    const doneFact = detectFact(done)?.kind
    const doneText = foldFacts(done)
    const seen = new Set((asked || []).map((q) => foldFacts(q)))
    return out
        .filter(Boolean)
        .filter(([k, q]) => k !== doneFact && !(k === 'summary' && /summar/.test(doneText)) && !(k === 'explain' && /under the hood|how does .* work/.test(doneText)) && !seen.has(foldFacts(q)))
        .map(([, q]) => q)
        .slice(0, 3)
}

function articleAnswer(r, fact) {
    const title = `**${r.title}**`
    switch (fact.kind) {
        case 'author': {
            const when = r.published ? `, published ${fmtDate(r.published)}${r.updated ? ` and updated ${fmtDate(r.updated)}` : ''}` : ''
            return r.author ? `${title} was written by **${r.author}**${when}.` : `The article doesn't name an author.`
        }
        case 'date':
            return r.published
                ? `${title} was published on ${fmtDate(r.published)}${r.updated ? ` and last updated on ${fmtDate(r.updated)}` : ' (no later update is recorded)'}.`
                : 'The article has no recorded publication date.'
        case 'readTime':
            return r.readTime ? `${title} is about a ${r.readTime.replace(/ read$/, '')} read.` : 'No reading time is recorded.'
        case 'category':
            return `${title} is filed under **${r.category || 'no category'}**${r.tags.length ? `, tagged ${r.tags.join(', ')}` : ''}.`
        case 'outline':
            return `${title} has ${r.sections.length} sections:\n${list(r.sections.map((s) => `${s.title}${s.subheadings.length ? ` (${s.subheadings.join('; ')})` : ''}`))}`
        case 'disclaimer':
            return r.disclaimer ? `The article's disclaimer: ${r.disclaimer}` : 'The article has no disclaimer.'
        case 'references': {
            if (!r.references.length) return `${title} lists no references.`
            return `${title} cites ${r.references.length} source${r.references.length === 1 ? '' : 's'}:\n${r.references.map((x) => `${x.n}. ${x.title}${x.publisher ? ` (${x.publisher})` : ''}${x.url ? `, ${host(x.url)}` : ''}`).join('\n')}\n\nThe full links are in the article's References list (${r.url}).`
        }
        case 'figure': {
            if (!r.figures.length) return `${title} has no numbered figures.`
            const n = fact.n === -1 ? r.figures.length : fact.n
            const f = r.figures.find((x) => x.n === n)
            if (!f) return `${title} has ${r.figures.length} numbered figure${r.figures.length === 1 ? '' : 's'} (Figure 1 to Figure ${r.figures.length}); there is no Figure ${n}.`
            return [
                `**Figure ${f.n}** is in the section "${f.section}".`,
                f.caption ? `Caption: ${f.caption}` : '',
                f.alt ? `What it shows: ${f.alt}` : '',
                f.credit ? `Credit: ${f.credit}${f.usageRights ? ` (${f.usageRights})` : ''}.` : '',
            ].filter(Boolean).join('\n\n')
        }
        case 'table': {
            if (!r.tables.length) return `${title} has no tables.`
            const n = fact.n === -1 ? r.tables.length : fact.n
            const t = r.tables.find((x) => x.n === n)
            if (!t) return `${title} has ${r.tables.length} table${r.tables.length === 1 ? '' : 's'}; there is no Table ${n}.`
            const rows = t.rows.map((row) => `- ${row.map((c, i) => (t.columns[i] && i > 0 ? `${t.columns[i]}: ${c}` : c)).join('; ')}`)
            return `**Table ${t.n}${t.caption ? `: ${t.caption}` : ''}** (section "${t.section}"):\n${rows.join('\n')}`
        }
        default: return null
    }
}

function serviceAnswer(r, fact) {
    const name = `**${r.title}**`
    switch (fact.kind) {
        case 'price':
            return r.priceLabel ? `The ${name} service is priced at ${r.priceLabel} (/services/${r.slug}). Final scope is agreed before work starts.` : null
        case 'deliverables':
            return r.deliverables.length ? `The ${name} service includes:\n${list(r.deliverables)}${r.youProvide.length ? `\n\nYou provide: ${r.youProvide.join('; ')}.` : ''}` : null
        case 'duration':
            return r.deliveryWindow ? `${name}: ${r.deliveryWindow}${r.supportLevel ? ` Support: ${r.supportLevel}.` : ''}` : null
        default: return null
    }
}

function projectAnswer(r, fact, persons = [], asked = '') {
    const name = `**${shortName(r.name, r.aliases)}**`
    switch (fact.kind) {
        case 'team': {
            if (r.team.length) {
                const where = r.teamSource === 'portfolio' ? 'The project page lists' : 'The knowledge base lists'
                return `${where} ${r.team.length} people on ${name}:\n${list(r.team.map(personLine))}\n\nThese are the listed team roles; the records don't break down who wrote which part beyond them.`
            }
            return `${name} is one of Gaurav Kumar Yadav's portfolio projects. The portfolio lists no other team members for it, so I can't name anyone else; that alone doesn't prove nobody else contributed.${r.github ? ` The repository's contributor list on GitHub (${r.github}) shows who committed code.` : ''}`
        }
        case 'role': {
            // "Khushi's role" → that person; "his role" with nobody named → Gaurav.
            const who = persons.length ? persons : [{ name: OWNER_NAME }]
            const lines = []
            for (const p of who) {
                const m = (r.team || []).find((x) => x.name === p.name)
                if (m) lines.push(`On ${name}, ${personLine(m)}.`)
                else if (p.name === OWNER_NAME && !(r.team || []).length) lines.push(`${name} is Gaurav's own portfolio project; no separate role or other team members are listed for it.`)
                else {
                    const elsewhere = (p.projects || []).filter((x) => x.group !== r.group)
                    lines.push(`${p.name} isn't listed on the ${name} team.${elsewhere.length ? ` ${p.name} is listed on: ${elsewhere.map((x) => `${x.name || x.group}${x.role ? ` (${x.role})` : ''}`).join(', ')}.` : ''}`)
                }
            }
            return `${lines.join('\n\n')}${persons.length ? '\n\nThe portfolio lists roles only; it does not detail each person\'s individual tasks.' : ''}`
        }
        case 'status': {
            const status = STATUS_TEXT[r.statusClass] || 'documented'
            return [
                r.live ? `${name} has a live demo: ${r.live}` : `No live demo link is recorded for ${name}.`,
                `Status: ${status}.`,
                r.github ? `Code: ${r.github}` : '',
                r.plannedFeatures?.length ? `Planned (not yet built): ${r.plannedFeatures.slice(0, 3).join('; ')}.` : '',
            ].filter(Boolean).join('\n')
        }
        case 'links': {
            const rows = [r.url?.startsWith('/') ? `Project page: ${r.url}` : '', r.github ? `Code: ${r.github}` : '', r.live ? `Live demo: ${r.live}` : '']
            const got = rows.filter(Boolean)
            return got.length ? `Links for ${name}:\n${list(got)}` : `No public links are recorded for ${name}.`
        }
        case 'stack':
            if (/\b(database|db|backend|frontend|hosting|deploy\w*)\b/.test(asked)) return null // a narrower question: let retrieval answer
            return r.stack.length
                ? `${name} is built with ${r.stack.join(', ')}${r.stackDocumented ? '' : ' (the records describe the stack only loosely)'}.`
                : `The records don't document ${name}'s technology stack.`
        default: return null
    }
}

/**
 * The exact answer, or null when the records hold nothing for it (the caller
 * then answers normally, with the subject as context).
 * Returns { text, sources, followUps, entities }.
 */
export function answerFact({ index, fact, subject, persons = [], asked = '', priorQuestions = [] }) {
    if (!subject) return null
    const r = record(index, subject.group)
    if (!r) return null
    let text = null
    const kind = kindOfGroup(subject.group)
    if (kind === A) text = articleAnswer(r, fact)
    else if (kind === S) text = serviceAnswer(r, fact)
    else {
        // A person on several projects and none active: every listed role.
        if (subject.how === 'person' && fact.kind === 'role' && (subject.groups || []).length > 1) {
            const p = persons[0]
            const rows = p.projects.map((x) => {
                const rec = record(index, x.group)
                return `${shortName(rec?.name || x.group, rec?.aliases)}${x.role ? `: ${x.role}` : ''}`
            })
            return {
                text: `**${p.name}** is listed on ${rows.length} of Gaurav's projects:\n${list(rows)}\n\nThe portfolio lists roles only, not individual tasks.`,
                sources: p.projects.map((x) => record(index, x.group)).filter((x) => x?.url?.startsWith('/')).slice(0, 3).map((x) => ({ title: shortName(x.name, x.aliases), url: x.url, type: 'project' })),
                followUps: p.projects.slice(0, 2).map((x) => `Who worked on ${shortName(record(index, x.group)?.name || x.group, record(index, x.group)?.aliases)}?`),
                entities: [],
            }
        }
        text = projectAnswer(r, fact, persons.map((p) => ({ ...p, projects: p.projects.map((x) => ({ ...x, name: shortName(record(index, x.group)?.name || x.group, record(index, x.group)?.aliases) })) })), foldFacts(asked))
    }
    if (!text) return null
    const title = kind === A ? r.title : kind === S ? r.title : shortName(r.name, r.aliases)
    const url = kind === S ? `/services/${r.slug}` : r.url
    return {
        text,
        sources: url && url.startsWith('/') ? [{ title, url, type: kind === A ? 'blog' : kind === S ? 'service' : 'project' }] : [],
        followUps: factFollowUps(index, subject.group, asked, priorQuestions),
        entities: [subject.group],
    }
}

/**
 * Evidence chunks for a fact that a model will explain ("Explain Figure 2",
 * "What does Table 1 show and why?"): the figure or table record first, so
 * nothing outranks it. Built from the records; adds no fact.
 */
export function pinnedEvidence(index, subject, fact) {
    const r = subject ? record(index, subject.group) : null
    if (!r || kindOfGroup(subject.group) !== A) return []
    const out = []
    if (fact.kind === 'figure') {
        const f = r.figures.find((x) => x.n === (fact.n === -1 ? r.figures.length : fact.n))
        if (f) out.push({ id: `${r.group}#figure-${f.n}`, type: 'blog', group: r.group, title: `${r.title}: Figure ${f.n}`, url: r.url, entity: r.title, text: articleAnswer(r, fact), contextChars: 1400, score: 1 })
        const section = index.chunks.find((c) => c.id === `${r.group}#${f?.sectionId}`)
        if (section) out.push({ ...section, score: 1 })
    } else if (fact.kind === 'table') {
        const t = r.tables.find((x) => x.n === (fact.n === -1 ? r.tables.length : fact.n))
        if (t) out.push({ id: `${r.group}#table-${t.n}`, type: 'blog', group: r.group, title: `${r.title}: Table ${t.n}`, url: r.url, entity: r.title, text: articleAnswer(r, fact), contextChars: 2400, score: 1 })
    }
    return out
}
