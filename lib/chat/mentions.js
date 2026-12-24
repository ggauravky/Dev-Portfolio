// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Which known things (projects, entries, services, posts, pages) an answer names.

import { sourcesOf } from './retrieve.js'

const fold = (text) => String(text || '').toLowerCase().replace(/[‐-―]/g, '-').replace(/\s+/g, ' ')
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Only named things link: a project, entry, service or post (not "Education").
const NAMEABLE = new Set(['project', 'roadmap', 'journey', 'service', 'blog'])

/**
 * Retrieved chunks the answer names: by its short title ("Kanoon-Mate AI Legal
 * Assistance Platform" up to ":" or "("), or by a distinctive first word
 * ("Kanoon-Mate", "SmartMess", "TechX26"). Only named things count.
 */
export function mentionedChunks(chunks, answer) {
    const text = fold(answer)
    const seen = new Set()
    return chunks
        .map((chunk) => {
            if (!NAMEABLE.has(chunk.type) || !chunk.title || !chunk.url) return null
            const short = fold(chunk.title.split(/[:(]/)[0].trim())
            let at = short.length >= 4 ? text.indexOf(short) : -1
            if (at < 0) {
                const first = chunk.title.split(/\s+/)[0]
                const distinctive = first.length >= 5 && /[A-Z].*[A-Z]|\d|-/.test(first.slice(1))
                const match = distinctive ? new RegExp(`\\b${escapeRe(fold(first))}\\b`).exec(text) : null
                at = match ? match.index : -1
            }
            return at < 0 ? null : { chunk, at }
        })
        .filter(Boolean)
        .sort((a, b) => a.at - b.at)
        .map(({ chunk }) => chunk)
        // One link per page (blog sections share their post's URL).
        .filter((chunk) => !seen.has(chunk.url) && seen.add(chunk.url))
}

// Site pages an answer points to by name ("the Services page").
const PAGE_MENTIONS = [
    [/\bprojects page\b/i, 'overview:projects'],
    [/\bjourney page\b/i, 'overview:journey'],
    [/\bservices page\b/i, 'overview:services'],
    [/\bblog page\b/i, 'overview:blog'],
]
export const mentionedPages = (index, answer) => PAGE_MENTIONS
    .filter(([re]) => re.test(answer))
    .map(([, id]) => index.chunks.find((c) => c.id === id))
    .filter(Boolean)

/** Valid citation numbers → the public link for each ({ title, url }; url may be ''). */
export function citationMap(valid) {
    return Object.fromEntries(Object.entries(valid).map(([n, chunk]) => {
        const [source] = sourcesOf([chunk])
        return [n, source ? { title: source.title, url: source.url } : { title: chunk.title.split(':')[0], url: '' }]
    }))
}
