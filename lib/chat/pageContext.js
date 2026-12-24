// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Page context (D-156). The browser says only which page the visitor is on (a
// path: "/projects/tasknexus", "/blog/irctc-tatkal-system-design"). Nothing
// else it could send (a title, a summary, a "this is about X") is read.
// The path counts only if it is exactly the page of a project, an article or a
// service in the index; anything else (an unknown slug, a list page, a made-up
// path, text) is no context at all. So a page can only ever point the answer
// at content the site already has, by the index's own name and URL.
//
// How the router uses it (router.js):
//   - a project or article the question names always wins (a topic change);
//   - "this", "here", "this article", "the project" mean the page;
//   - "it" / "that" mean the conversation's topic only if that turn was asked
//     on the same page; after the visitor moved to another page, the page;
//   - a question with no reference uses the page only when the page's own
//     sections match it about as well as anything else on the site, so "Is
//     he open to work?" asked on a project page still answers from everything.

import { nameOf } from './evidence.js'

export const MAX_PAGE_CHARS = 160
const PATH = /^\/[a-z0-9][a-z0-9/_-]*$/i
const KINDS = { project: 'project', blog: 'article', service: 'service' }

// One map per loaded index: page URL → { group, kind, name, url }.
const pagesOf = new WeakMap()

function pageMap(index) {
    let map = pagesOf.get(index)
    if (map) return map
    map = new Map()
    for (const chunk of index.chunks || []) {
        const kind = KINDS[chunk.type]
        const url = typeof chunk.url === 'string' ? chunk.url : ''
        // Only the site's own pages (a project's chunk may carry its repo URL).
        if (!kind || !chunk.group || !url.startsWith('/') || map.has(url)) continue
        if (kind === 'article' && !String(chunk.group).startsWith('blog:')) continue
        map.set(url, { group: chunk.group, kind, url })
    }
    for (const page of map.values()) page.name = pageName(index, page)
    pagesOf.set(index, map)
    return map
}

/** The article's own title: what every section title of it starts with. */
function pageName(index, page) {
    if (page.kind !== 'article') return nameOf(index, page.group)
    const titles = index.chunks.filter((c) => c.group === page.group).map((c) => String(c.title || ''))
    let prefix = titles[0] || ''
    for (const t of titles) while (prefix && !t.startsWith(prefix)) prefix = prefix.slice(0, -1)
    const cut = prefix.lastIndexOf(':')
    const name = (cut > 0 ? prefix.slice(0, cut) : prefix).trim()
    return name || page.group.replace(/^blog:/, '').replace(/-/g, ' ')
}

/** A clean path, or '' (query, hash and a trailing slash dropped). */
export function cleanPath(raw) {
    if (typeof raw !== 'string' || !raw || raw.length > MAX_PAGE_CHARS) return ''
    const path = raw.split(/[?#]/)[0].replace(/\/+$/, '')
    return PATH.test(path) ? path : ''
}

/**
 * The validated page for a path the browser sent, or null.
 * Returns { group, kind: 'project'|'article'|'service', name, url }.
 */
export function resolvePage(index, raw) {
    const path = cleanPath(raw)
    if (!path || !index) return null
    return pageMap(index).get(path) || null
}

// "This project", "here", "this article", "on this page", "the author's design here".
export const HERE = /\b(this|these|current)\s+(project|app|application|system|article|post|blog|note|case study|page|service|design|one|write-?up|tutorial|guide)\b|\b(here|on this page|on the page|in this (article|post|page|project))\b|\b(the|this)\s+(article|post|blog post|write-?up|case study)\b|\bis (project|article|page) (ka|ki|ke|me|mein)\b|\b(ye|yeh|iss?) (project|article|page|post)\b/i
// "This" on its own is the page the question was sent from; "this year" and "this answer" are not.
export const THIS = /\b(?:this|isko|iska|iski|iske|isme|ye|yeh)\b(?!\s+(?:year|month|week|time|summer|winter|semester|weekend|answer|reply|list|chat|conversation|web ?site|site|portfolio)\b)|इसे|इसको|इसका|इसकी|इसके|यह/i
// "It", "its stack", "that", "the project": the conversation's topic, else the page.
export const POINTING = /\b(it|its|it's|that|this(?!\s+(year|month|week|time|summer|winter|semester|weekend))|the project|the app|the system|the service|uska|uski|uske)\b/i
// A question about a thing's content rather than about Gaurav (stack, design,
// features, challenges, how it works, a summary).
export const CONTENT = /\b(tech(nolog(y|ies))?|tech stack|stack|built with|framework|librar(y|ies)|database|architecture|design(ed)?|decisions?|features?|challenges?|problems?|trade-?offs?|implement(ed|ation)?|how (does|did|do|is|was)|work(s|ing)?|under the hood|explain|summar(y|i[sz]e)|tl;?dr|key (points|ideas|takeaways)|overview|purpose|goal|why|scal(e|ing|ability)|load balanc\w*|cach(e|ing)|queue|api|deploy\w*|security|performance|limitations?|future|roadmap|improve\w*|lessons?|learn(ed|t)?)\b/i
// Questions plainly about the whole site or about Gaurav himself.
const ELSEWHERE = /\b(projects|services|articles|posts|hackathons|internships|journey|resume|cv|contact|email|hire|hiring|available|availability|open to|salary|price|cost|education|study|college|university|experience|worked|skills)\b/i

/**
 * Whether a question with nothing named should take the page as its subject.
 * `scores`: the page's best keyword score and the site's best (optional).
 */
export function pageFits(question, { pageBest = 0, siteBest = 0 } = {}) {
    const text = String(question || '')
    if (HERE.test(text)) return true
    // "What skills does it use?": pointing at a thing and asking about its content.
    if (POINTING.test(text) && CONTENT.test(text)) return true
    if (ELSEWHERE.test(text)) return false
    if (POINTING.test(text) || CONTENT.test(text)) return true
    // Nothing points at the page: only when the page answers it about as well
    // as the best section anywhere on the site.
    return pageBest > 0 && pageBest >= siteBest * 0.8
}

/** The note the model reads in <resolved> (index text only, never the browser's). */
export function pageNote(page) {
    if (!page) return ''
    const what = page.kind === 'article' ? 'the article' : page.kind === 'service' ? 'the service page' : 'the project'
    return `The visitor is reading ${what} "${page.name}" (${page.url}). "This", "here" and references the question does not name mean it.`
}
