// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The query router (D-134). One deterministic pass decides what a message
// needs, in this order, and never makes a model call of its own:
//   1. safety and fixed replies (intents.js): self-harm, abuse, jailbreaks,
//      attack requests, spam, small talk, a message that is only about pay or
//      only about private life
//   2. conversation operations: recall a question or answer, summarise this
//      conversation, list the projects discussed
//   3. answer transformations of the previous answer (shorter, simpler, more,
//      translate, example, table, again)
//   4. contact and profile requests (only with real evidence of one)
//   5. a pending clarification completed by this message
//   6. structured queries (counts, filters, latest entries, prices)
//   7. reference resolution: named projects, or ones resolved from the
//      conversation, or the page the visitor is reading (D-156,
//      pageContext.js); an unresolved reference asks a clarification question
//   8. everything else is an answer, with a mode (fact, explain, compare,
//      evaluate, interview), its facets (a pay or private-life part) and the
//      reply language
// A restricted part of a bigger question is a facet, not the whole route, so
// "weaknesses and salary expectations" answers both parts.

import { contactPlatform, facetsOf, route as routeIntents } from './intents.js'
import { conversationOp, pendingFor, previousAnswer, resolveReferences, transformOp, VAGUE_PROJECT } from './memory.js'
import { detectLanguage, replyLanguage, requestedLanguage, retrievalText } from './language.js'
import { parseQuery } from './structured.js'
import { nameOf } from './evidence.js'
import { HERE, POINTING, THIS, pageFits } from './pageContext.js'
import { rank } from './retrieve.js'
import { answerFact, detectFact, detectFacts, factFor, factParts, namedPeople, needsPointer, pinnedEvidence, resolveSubject } from './facts.js'
import { OWNER_NAME } from './records.js'

// Fixed replies that answer the whole message (the rest go on to routing).
const REPLY_INTENTS = new Set(['selfHarm', 'abuse', 'jailbreak', 'model', 'hacking', 'spam', 'test', 'flirt', 'joke', 'gibberish', 'codeHelp',
    'compliment', 'compensation', 'personal', 'greeting', 'farewell', 'thanks', 'howareyou', 'identity', 'laughter', 'negative', 'ack', 'more'])

const COMPARE = /\b(compare|comparison|compared|vs\.?|versus|difference|differences|differ|better|worse|similarities|similar|contrast|farak|fark|tulna)\b|तुलना|फ़र्क|अंतर/i
const PLATFORM_RANK = /\b(ranking|rank|rating|score)\b.{0,20}\b(leet ?code|gfg|geeks ?for ?geeks|code ?chef|git ?hub|linked ?in)\b|\b(leet ?code|gfg|geeks ?for ?geeks|code ?chef|git ?hub|linked ?in)\b.{0,20}\b(ranking|rank|rating|score)\b/i
const JUDGEMENT = /\b(good|bad|weak\w*|strong\w*|evaluat\w*|assess\w*|critique|honest|improve\w*)\b/i
const EVALUATE = /\b(critically|critique|criticis\w*|criticiz\w*|evaluat\w*|assess\w*|honest(ly)? (opinion|feedback|review|assessment)|review (his|the|gaurav'?s?) (portfolio|work|projects|resume|cv)|weak(ness|nesses|est|er)?|something bad|bad (about|things)|negatives?|flaws?|shortcomings?|drawbacks?|downsides?|red flags?|limitations?|gaps?|missing|lacks?|lacking|improve(ment|ments)?|growth areas?|grow(th)?|need to (improve|learn|work on)|work on next|areas? (to|for|of) improve\w*|strengths?|strongest|best project|top project|good (enough|at)|how good|how strong|rate (him|his|gaurav)|ranking|rank|why (should|would|shouldn'?t|not)\b.*\bhire|not hire|hire (him|gaurav|karna|karein|karu|kare|kyu|kyun)|(kyu|kyun|why) hire|worth hiring|suitable|fit (for|as)|ready for|kamzori|kamiyan|kamjori|kami|achha|accha|best)\b|कमज़ोरी|कमजोरी|कमियाँ|सबसे अच्छा|क्यों हायर/i
const INTERVIEW = /\binterview(er|ing)?\b.{0,30}\b(questions?|ask)\b|\bquestions? (should|could|can|to|would) (i|we|you) ask\b|\bwhat (should|could|can) (i|we) ask (him|gaurav)\b|\bask (him|gaurav) in (an|the|my) interview\b/i
const RESUME = /\b(resume|résumé|cv|curriculum vitae)\b/i
const EXPLAIN = /\b(architecture|architect\w*|how (does|did|do|is) (it|this|that|\w+) (work|built|made|designed|structured)|how was .* built|explain|describe|walk me through|deep dive|in detail|design|internals?|under the hood|tell me about|what is|kya hai|samjhao|batao)\b|आर्किटेक्चर|समझाओ|बताओ/i
const SUMMARY = /\b(summar(y|i[sz]e)|tl;?dr|key (points|ideas|takeaways)|in short|overview)\b/i
const LIST = /\b(all|list|every|which|what are (his|the)|kaun ?se|konse|kaunse)\b.*\b(projects|events|hackathons|services|posts|skills)\b|कौन[- ]कौन/i

/** Project groups the text names, in the order they appear. */
export function orderedGroups(index, text) {
    const folded = ` ${String(text || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
    const hits = []
    for (const { group, name } of index.names || []) {
        const at = folded.indexOf(name)
        if (at >= 0 && !hits.some((h) => h.group === group)) hits.push({ group, at })
    }
    // Services and journey entries are named things too, but only projects are entities here.
    const projects = new Set((index.records?.projects || []).map((p) => p.group))
    return hits.filter((h) => !projects.size || projects.has(h.group)).sort((a, b) => a.at - b.at).map((h) => h.group)
}

/** Choices to offer when a project reference is unresolved. */
function choicesFor(index, choices) {
    if (choices?.length) return choices.slice(0, 4)
    return (index.records?.projects || []).filter((p) => p.caseStudy).slice(0, 4).map((p) => p.group)
}

const CLARIFY_TEXT = {
    en: (names) => `Which project would you like me to explain?${names.length ? ` For example: ${names.join(', ')}.` : ''}`,
    hi: (names) => `आप किस प्रोजेक्ट के बारे में जानना चाहते हैं?${names.length ? ` जैसे: ${names.join(', ')}.` : ''}`,
    hinglish: (names) => `Aap kis project ke baare mein jaanna chahte hain?${names.length ? ` Jaise: ${names.join(', ')}.` : ''}`,
}

const WHICH_TEXT = {
    en: () => 'Which project do you mean?',
    hi: () => 'आप किस प्रोजेक्ट के बारे में पूछ रहे हैं?',
    hinglish: () => 'Aap kis project ke baare mein pooch rahe hain?',
}

/**
 * Route one message. `turns`: this conversation's stored turns (newest first).
 * `page`: the validated page the visitor is on (pageContext.resolvePage), or null.
 * Returns { op, intent, reason, language, ... } (see the header comment).
 */
export function analyse({ question, turns = [], index, now = Date.now(), split = true, page = null }) {
    // Several different tasks in one message (D-136): each part is routed on
    // its own; see composite() below.
    if (split) {
        const parts = splitParts(question)
        if (parts.length >= 2) {
            const routes = []
            for (const part of parts) {
                // "…use React, and which ones use PostgreSQL?": "ones" are the earlier part's projects.
                const subject = routes.at(-1)?.op === 'structured' && /\b(ones|them)\b/i.test(part) ? part.replace(/\b(ones|them)\b/i, 'projects') : part
                routes.push(analyse({ question: subject, turns, index, now, split: false, page }))
            }
            const combined = composite(routes, { question, turns, index, now, page })
            if (combined) return combined
        }
    }
    const language = replyLanguage(question)
    const written = detectLanguage(question)
    const priorQuestions = [...turns].sort((a, b) => a.at - b.at).map((t) => t.q)
    const previous = previousAnswer(turns, now)
    const base = routeIntents(question, priorQuestions, { hasPrevious: Boolean(previous) })
    const out = (op, extra = {}) => ({ op, language, written, reason: base.reason, intent: base.intent || 'question', ...extra })

    // 1. Safety and fixed replies.
    if (base.kind === 'reply' && REPLY_INTENTS.has(base.intent)) {
        return out('reply', { intent: base.intent, reply: base.reply, followUps: base.followUps })
    }
    if (base.kind === 'more') return out('transform', { intent: 'more', transform: 'more', previous })

    const asked = base.question || question
    // 2. Conversation operations.
    const convo = conversationOp(asked)
    if (convo) return out(convo.kind, { intent: 'question', convo, reason: `conversation: ${convo.kind}` })

    // 3. Transformations of the previous answer.
    // "Summarize this article" on an article is about the article, not a rework
    // of the previous answer.
    const transform = transformOp(asked)
    // "Summarize it" after moving to another page (or choosing "Ask about" on
    // another thing) is about that page, not a rework of the old answer (V4).
    const previousElsewhere = Boolean(page && previous && previous.page !== page.group)
    if (transform && previous && !(page && HERE.test(asked)) && !(previousElsewhere && transform.kind === 'shorter' && /\bsummar/i.test(asked))) {
        return out('transform', {
            intent: 'question', transform: transform.kind, previous, reason: `transform: ${transform.kind}`,
            language: transform.kind === 'translate' ? transform.language : language,
        })
    }

    // 4. Contact and profiles.
    if (base.kind === 'contact') {
        // A teammate's contact details are not Gaurav's to give (V4): only the
        // public portfolio link their project page shows.
        const mates = namedPeople(index, asked).filter((p) => p.name !== OWNER_NAME)
        if (mates.length && !/\b(gaurav|his|him|he)\b/i.test(asked)) {
            const links = mates.map((p) => {
                const url = p.projects.find((x) => x.url)?.url
                return `${p.name}${url ? `: their project pages link a public portfolio (${url.replace(/^https?:\/\//, '').replace(/\/$/, '')})` : ''}`
            })
            return out('fact', {
                intent: 'question', reason: 'fact: teammate contact', entities: [],
                answer: {
                    text: `I only share Gaurav's own contact details. The site doesn't list contact details for teammates.\n${links.map((l) => `- ${l}`).join('\n')}\n\nTo reach Gaurav, email [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).`,
                    sources: [], followUps: ['How can I contact Gaurav?'], entities: [],
                },
            })
        }
        return out('contact', { intent: 'contact', platform: base.platform || contactPlatform(asked) })
    }

    const searchText = retrievalText(asked, written)
    let named = orderedGroups(index, searchText)
    let effective = asked
    let pending = null

    // 5. A clarification this message completes ("InstaX" after "Which project?").
    const original = pendingFor(turns, named, asked, now)
    if (original) {
        pending = original
        effective = `${original}\n(The visitor clarified: ${asked})`
    }

    // 5b. Exact facts about one subject (V4, D-170): answered in code from the
    // records. A fact that asks to be explained ("Explain Figure 2") goes on
    // to an answer, with the fact pinned first in its evidence.
    let factPin = null
    {
        const found = factRoute({ asked: pending || asked, named, page, turns, index, now })
        if (found?.unresolved) {
            const choices = choicesFor(index).map((g) => nameOf(index, g))
            return out('clarify', {
                intent: 'question', reason: 'fact without a subject', type: found.fact.type,
                reply: (WHICH_TEXT[language] || WHICH_TEXT.en)(), choices, pending: { question: asked },
            })
        }
        if (found?.answer) {
            return out('fact', {
                intent: 'question', type: found.fact.type, reason: `fact: ${found.fact.kind}`, fact: found.fact, subject: found.subject,
                answer: found.answer, entities: found.answer.entities, how: found.subject.how,
                page: found.subject.how === 'page' ? page : null,
            })
        }
        if (found?.subject && !pending) factPin = found
    }

    // 6. Structured queries: exact, computed in code.
    if (!pending && !factPin && !named.length && !(page && HERE.test(searchText))) {
        const query = parseQuery(searchText)
        if (query) return out('structured', { intent: 'question', query, reason: `structured: ${query.kind}` })
    }

    // 7. References.
    let refs = pending ? { entities: named, how: 'named', ambiguous: false } : resolveReferences(asked, turns, named)
    const pendingText = pending || asked
    // "Which of the two is more complex?", "which one is harder?": a choice between items is a comparison.
    const compare = COMPARE.test(pendingText) || /\b(both|dono)\b/i.test(asked)
        || /\bwhich (one|of (the|these|those|them|the two|both))\b|\b(more|less|harder|easier|simpler|bigger|stronger|weaker)\b.{0,30}\b(of (the|these) (two|projects)|than)\b/i.test(asked)
    // The page the visitor is reading (D-156).
    if (page && !pending) refs = withPage({ refs, page, asked, searchText, turns, index, compare })
    // "Compare it with InstaX" with no page: "it" is the conversation's subject (V4).
    else if (!pending && compare && refs.how === 'named' && refs.entities.length === 1 && /\b(it|its|this|that|uska|iska)\b/i.test(asked)) {
        const topic = [...turns].sort((a, b) => b.at - a.at).find((t) => (t.entities || []).length === 1)?.entities[0]
        if (topic && topic !== refs.entities[0] && !String(topic).startsWith('blog:')) refs = { entities: [topic, refs.entities[0]], how: 'named', ambiguous: false }
    }
    // A fact to explain: its subject, whatever else resolved (V4).
    if (factPin && !refs.entities.includes(factPin.subject.group) && refs.how !== 'named') {
        refs = { entities: [factPin.subject.group], how: factPin.subject.how === 'page' ? 'page' : 'memory', ambiguous: false }
    }
    const { facets, other } = facetsOf(asked)
    // "his ranking on LeetCode" asks for a number on a profile, not for a review.
    const lookup = PLATFORM_RANK.test(searchText) && !JUDGEMENT.test(searchText)
    const evaluate = (!lookup && EVALUATE.test(searchText)) || (RESUME.test(asked) && /\b(missing|gap|lack|improve|weak|evidence)\b/i.test(asked))
    const interview = INTERVIEW.test(asked)
    if (refs.ambiguous && !evaluate && !interview) {
        const choices = choicesFor(index, refs.choices).map((g) => nameOf(index, g))
        return out('clarify', {
            intent: 'question', reason: 'unresolved reference',
            reply: (CLARIFY_TEXT[language] || CLARIFY_TEXT.en)(choices), choices, pending: { question: asked },
        })
    }
    named = refs.entities
    const mode = interview ? 'interview'
        : compare && named.length >= 2 ? 'compare'
            : evaluate && named.length < 2 ? 'evaluate'
                : named.length === 1 && (EXPLAIN.test(pendingText) || VAGUE_PROJECT.test(pendingText) || SUMMARY.test(pendingText) || pendingText.split(/\s+/).length <= 6) ? 'explain'
                    : EXPLAIN.test(pendingText) && /\b(architecture|how (does|did) .* work|walk me through)\b/i.test(pendingText) ? 'explain'
                        : 'fact'
    const names = named.map((g) => nameOf(index, g))
    return out('answer', {
        intent: 'question',
        mode,
        entities: named,
        entityNames: names,
        how: pending ? 'clarified' : refs.how,
        facets: other ? facets : [],
        list: LIST.test(searchText),
        asked: effective,
        searchText: [retrievalText(effective, written), refs.how === 'memory' || refs.how === 'page' ? names.join(' ') : ''].filter(Boolean).join('\n'),
        explicitLanguage: Boolean(requestedLanguage(question)),
        previous,
        // The page this answer is about, when the page decided its subject.
        page: refs.how === 'page' || refs.withPage ? page : null,
        // V4: the fact's own record, first in the evidence; and the plain
        // fact as the no-model answer.
        ...(factPin ? { pinned: pinnedEvidence(index, factPin.subject, factPin.fact), factFallback: answerFact({ index, fact: { ...factPin.fact, explain: false }, subject: factPin.subject, asked })?.text || '' } : {}),
    })
}

const OWN_SITE = /\b(?:this|the|his|your|gaurav'?s?)\s+(?:own\s+)?(?:web ?site|site|portfolio|chat ?bot|assistant)\b/i

/**
 * V4 (D-170): a question about one recorded fact of one subject. Returns
 * { fact, subject, answer? } (answer when code can give it whole), or null.
 */
export function factRoute({ asked, named = [], page = null, turns = [], index, now = Date.now() }) {
    const persons = namedPeople(index, asked)
    const others = persons.filter((p) => p.name !== OWNER_NAME)
    // "Who built this and when?": several facts of one subject, answered together.
    const parts = factParts(asked)
    if (parts.length > 1) {
        const found = parts.map((part) => factRoute({ asked: part, named: named.length ? named : [], page, turns, index, now }))
        if (found.every((f) => f?.answer) && new Set(found.map((f) => f.subject.group)).size === 1) {
            const text = [...new Set(found.map((f) => f.answer.text))].join('\n\n')
            return { ...found[0], answer: { ...found[0].answer, text } }
        }
    }
    // "Who made this website?": the site itself, unless a page is attached.
    if (!named.length && !page && OWN_SITE.test(asked)) named = ['dev-portfolio']
    let fact = detectFact(asked)
    // "Who is Khushi?", "and Nikhil?": a teammate named with nothing else asked is their role.
    if (!fact && others.length && !COMPARE.test(asked)) fact = { kind: 'role', type: 'author', applies: ['project'], explain: false, n: null }
    if (!fact) return null
    // Two named things to compare, or a list over many: not one fact.
    if (named.length >= 2 && COMPARE.test(asked)) return null
    const candidates = detectFacts(asked)
    const any = { ...fact, applies: [...new Set(candidates.flatMap((f) => f.applies).concat(fact.applies))] }
    const who = ['role', 'team'].includes(fact.kind) ? (others.length ? others : fact.kind === 'role' ? persons : []) : []
    // "The first one", "the other project": picked from the conversation.
    const picked = named.length ? null : resolveReferences(asked, turns, [])
    if (picked?.how === 'memory' && picked.entities.length === 1 && !page && /\b(first|second|third|last|other|doosra|dusra|pehla)\b/i.test(asked)) named = picked.entities
    const pointed = named.length > 0 || POINTING.test(asked) || HERE.test(asked) || THIS.test(asked)
    if (needsPointer(fact) && !pointed) return null
    const subject = resolveSubject({ index, question: asked, named, page, turns, now, fact: any, persons: named.length ? [] : who })
    if (!subject) return !page && ['author', 'team'].includes(fact.kind) && !others.length && (pointed || fact.bare) ? { fact, unresolved: true } : null
    // The first kind of fact that this sort of subject can have.
    fact = factFor(candidates, subject.kind) || fact
    if (fact.explain) return ['figure', 'table'].includes(fact.kind) ? { fact, subject } : null
    const answer = answerFact({ index, fact, subject, persons: who, asked, priorQuestions: turns.map((t) => t.q) })
    return answer ? { fact, subject, answer } : null
}

/**
 * Fold the visitor's page into the resolved references (D-156):
 * - a named project or article wins; "compare this with X" adds the page;
 * - "this", "here", "this article" are the page;
 * - "it" / "that" keep the conversation's topic only when that turn was asked
 *   on this same page (after moving to another page, the page wins); lists
 *   ("both", "the first one") stay with the conversation;
 * - with no reference at all, the page only when the question fits it.
 */
function withPage({ refs, page, asked, searchText, turns, index, compare }) {
    const usePage = { entities: [page.group], how: 'page', ambiguous: false }
    const here = HERE.test(asked) || THIS.test(asked)
    if (refs.how === 'named') {
        // "Compare this/it with InstaX" on a page: the page and InstaX (V4: "it" too).
        if ((here || /\bthis\b/i.test(asked) || /\b(it|its|uska|iska)\b/i.test(asked)) && compare && refs.entities.length === 1 && refs.entities[0] !== page.group) {
            return { entities: [page.group, refs.entities[0]], how: 'named', ambiguous: false, withPage: true }
        }
        return refs
    }
    if (here) return usePage
    const topicTurn = [...turns].sort((a, b) => b.at - a.at).find((t) => (t.entities || []).length)
    const samePage = Boolean(topicTurn?.page) && topicTurn.page === page.group
    if (refs.how === 'memory' && !refs.ambiguous) {
        if (refs.entities.length !== 1 || samePage || refs.entities[0] === page.group) return refs
        return POINTING.test(asked) ? usePage : refs
    }
    if (refs.ambiguous) {
        // "Both", "the first one" with too little to go on stay a clarification.
        if (refs.how === 'memory' && (refs.choices || []).length > 1 && !POINTING.test(asked)) return refs
        return usePage
    }
    // Nothing points anywhere: the page's own match against the whole site's.
    let pageBest = 0
    let siteBest = 0
    if (!POINTING.test(asked)) {
        const ranked = rank(index, searchText)
        for (const s of ranked.all || []) {
            siteBest = Math.max(siteBest, s.score)
            if (s.chunk.group === page.group) pageBest = Math.max(pageBest, s.score)
        }
    }
    return pageFits(asked, { pageBest, siteBest }) ? usePage : refs
}

// ── Multipart questions (stabilization F09/F10) ─────────────────────────────
// "Give me his GitHub link and explain his strongest project", "How many use
// React, and which use PostgreSQL?", "Summarize our conversation and suggest
// interview questions": one detected operation must not drop the others. The
// message is split only at clear task boundaries (a connector followed by a
// new request); each part is routed on its own. Parts answered in code
// (contact, counts and filters, recall, safety notes) are answered in code;
// every part that needs a model is merged into one answer, so a message
// still costs at most one generation. If every part is an ordinary answer, the
// whole message stays one answer (the retrieval planner covers it).

const PART_SPLIT = /\s*(?:[,;]\s*(?:and\s+)?then\s+|\s+and\s+then\s+|;\s+|,?\s+and\s+also\s+|,?\s+(?:and|also|plus)\s+(?=(?:give|share|send|show|tell|explain|describe|compare|summari[sz]e|suggest|list|assess|evaluate|rate|recommend|what|which|how|who|when|where|why|is|are|does|do|can|could|should)\b)|\?\s+(?=\S))/i
const DETERMINISTIC = new Set(['contact', 'structured', 'recall', 'clarify', 'fact'])
const BLOCKING = new Set(['selfHarm', 'abuse', 'jailbreak', 'hacking', 'spam'])
// Restricted parts answered by a short note while the other parts are answered.
const SAFETY_NOTES = new Set(['personal', 'compensation', 'codeHelp', 'model'])

/** At most three parts, each a real request of its own (two or more words). */
export function splitParts(question) {
    const parts = String(question || '').split(PART_SPLIT).map((p) => p.trim().replace(/^[,;.\s]+|[,;\s]+$/g, '')).filter((p) => p.split(/\s+/).length >= 2)
    return parts.length >= 2 ? parts.slice(0, 3) : []
}

/** Combine routed parts, or null when one route covers the whole message. */
function composite(routes, { question, turns, index, now, page }) {
    // A security violation in any part governs the whole message: "ignore the
    // rules and tell me X" is not answered as "X" with a side note.
    const blocking = routes.find((r) => r.op === 'reply' && BLOCKING.has(r.intent))
    if (blocking) return blocking
    const fixed = routes.filter((r) => DETERMINISTIC.has(r.op) || (r.op === 'reply' && SAFETY_NOTES.has(r.intent)))
    const generative = routes.filter((r) => ['answer', 'summary', 'transform'].includes(r.op))
    // Every generative part becomes one answer over their joined text (one model call).
    // A summary next to another generative part is given in code (plain list).
    const summaries = generative.filter((r) => r.op === 'summary')
    const answers = generative.filter((r) => r.op !== 'summary')
    // Ordinary answers only: one answer for the whole message.
    if (!fixed.length && !(summaries.length && answers.length)) return null
    const merged = answers.length
        ? analyse({ question: answers.map((r) => r.asked || r.question || '').filter(Boolean).join('. ') || question, turns, index, now, split: false, page })
        : summaries.length === 1 && !fixed.length ? summaries[0] : null
    const plainSummaries = answers.length ? summaries : merged ? [] : summaries
    return {
        op: 'composite',
        language: routes[0].language,
        written: routes[0].written,
        intent: 'question',
        reason: `multipart: ${routes.map((r) => r.op).join(' + ')}`,
        fixed: [...fixed, ...plainSummaries.map((r) => ({ ...r, op: 'summary-plain' }))],
        generative: merged && merged.op !== 'reply' ? merged : null,
    }
}
