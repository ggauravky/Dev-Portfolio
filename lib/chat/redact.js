// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Visitor text is cleaned before it reaches any provider, the embedder or Mongo
// (D-101). Gemini's free-tier terms ask that no personal information be sent,
// so emails and phone numbers are replaced with placeholders. This is a
// best-effort filter, not a guarantee; the Privacy page must say so.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
// 10+ digits, optionally with a leading +, spaces, dots, dashes or brackets.
const PHONE = /\+?\d(?:[\s().-]*\d){9,}/g
const YEAR = /^(19|20)\d\d$/
const AMOUNT = /^[1-9]\d{0,6}(00|50|99)$/
// "2023 2024 2025", "2025-07-20 2025-08-19" and "1000 - 2000 - 5000" are long
// runs of digits too, but they are years, dates and amounts, not a number to call.
function isPhone(match) {
    if (match.startsWith('+')) return true
    const groups = match.split(/[^\d]+/).filter(Boolean)
    if (groups.length < 2) return true
    if (groups.some((g) => YEAR.test(g)) && groups.every((g) => YEAR.test(g) || g.length <= 2)) return false
    // Two groups of five is how a mobile number is written ("98765 43200").
    const mobile = groups.length === 2 && /^[6-9]\d{4}$/.test(groups[0]) && groups[1].length === 5 && !groups.every((g) => g.endsWith('000'))
    return mobile || !groups.every((g) => AMOUNT.test(g) || YEAR.test(g))
}
const CONTROL = new RegExp('[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028\u2029\uFEFF]', 'g')
// Chat-template and delimiter look-alikes a visitor could paste in.
const TEMPLATE_TOKENS = /<\|[^|>]{0,40}\|>|<\/?\s*(?:system|context|source|assistant|user|visitor_question|earlier_questions|previous_turn|likely_topic|resolved_reference|spelling_hint)[^>]{0,40}>/gi

export function redactPII(text) {
    return String(text || '')
        .replace(EMAIL, '[email]')
        .replace(PHONE, (match) => (isPhone(match) ? '[phone]' : match))
}

/** Normalise visitor input: no control characters or template tokens, trimmed. */
export function cleanUserText(text, maxChars) {
    const cleaned = redactPII(String(text || '').replace(CONTROL, ' ').replace(TEMPLATE_TOKENS, ' '))
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    return maxChars ? cleaned.slice(0, maxChars) : cleaned
}

/** Cache key form of a question: lower case, letters/digits only, single spaces. */
export function normaliseQuestion(text) {
    return String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

const SAYS_NAME = /\b(my name is|my name['’]s|i am|i['’]m|im|this is|call me|mera naam|myself|मेरा नाम)\s+((?:\p{Lu}[\p{L}\p{M}'’-]*|(?!(?:a|an|the|not|new|here|looking|trying|from|working|hiring|interested|building|just|so|in|on|at)\b)\p{L}[\p{L}\p{M}'’-]*)(?:\s+\p{Lu}[\p{L}\p{M}'’-]*)?)/giu
const CAPITALS = /(?<=[^.?!\s]\s+)\p{Lu}[\p{L}\p{M}'’-]+(?:\s+\p{Lu}[\p{L}\p{M}'’-]+)*/gu

/**
 * A question with emails, phone numbers and people's names taken out, for the
 * list of missed questions. A capitalised word the site itself doesn't use
 * counts as a name. Best effort: a name typed in lower case can stay.
 */
export function withoutNames(text, index) {
    const own = siteWords(index)
    return cleanUserText(text)
        .replace(SAYS_NAME, '$1 [name]')
        .replace(CAPITALS, (words) => (words.split(/\s+/).every((w) => own.has(w.toLowerCase().replace(/['’]s$/, ''))) ? words : '[name]'))
}

const wordsOf = new WeakMap()
function siteWords(index) {
    if (!index) return new Set()
    if (!wordsOf.has(index)) wordsOf.set(index, new Set(['i', ...(index.chunks || []).flatMap((c) => `${c.title} ${c.text}`.toLowerCase().match(/[\p{L}\p{M}'’-]+/gu) || [])]))
    return wordsOf.get(index)
}
