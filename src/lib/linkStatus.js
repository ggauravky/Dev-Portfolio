// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One list of project links known not to work, shared by the site (seo.js,
// projects.js: buttons, route shells, JSON-LD) and the chat assistant
// (lib/chat/corpus.js, records.js), so neither ever offers a dead link.
// `npm run chat:index -- --check` (inside `npm run build`) fails if one of
// these URLs reaches the chat index. Plain data, no imports: runs in Node,
// the browser bundle and the Vercel function.
//
// The data files keep the original strings (the owner may restore a repo).
// Remove an entry once its link works again, then run `npm run chat:index`.
// Demos last checked live: 2026-12-04; GitHub links: 2026-12-24.

export const UNAVAILABLE_LINKS = new Set([
    // Demo 404.
    'https://gauravky.pythonanywhere.com/static/index.html',
    // Streamlit app sends anonymous visitors to a sign-in gate (private app).
    'https://insightaudio.streamlit.app/',
])

const hasUrl = (url) => Boolean(url) && url !== '#'
const bare = (url) => String(url).replace(/\/+$/, '')
const DEAD = new Set([...UNAVAILABLE_LINKS].map(bare))

/** A link worth showing: set, not the `#` placeholder, not known dead (trailing slash ignored). */
export const isLiveLink = (url) => hasUrl(url) && !DEAD.has(bare(url))

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A dead URL plus anything after it in the same URL (sub-paths are dead too),
// but not a sentence's closing punctuation.
const DEAD_IN_TEXT = new RegExp(`(?:${[...DEAD].map(escape).join('|')})(?:[^\\s"'<>)\\]]*[^\\s"'<>)\\].,;:!?])?`, 'g')
export const UNAVAILABLE_TEXT = '(link currently unavailable)'

/** Free text with every known-dead URL replaced by a plain note. */
export const withoutUnavailableLinks = (text) => String(text ?? '').replace(DEAD_IN_TEXT, UNAVAILABLE_TEXT)

/** The known-dead URLs that occur in `text` (for build checks). */
export const unavailableLinksIn = (text) => [...DEAD].filter((url) => String(text).includes(url))
