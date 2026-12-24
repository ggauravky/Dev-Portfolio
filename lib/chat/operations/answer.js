// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// A question about Gaurav (D-134): exact answer from data was tried first
// (router, facts, structured). Here: cache → evidence → the owner's or the
// site's own written answer → model → verification → plain fallback.

import { ANSWER_POLICY, CACHE_SCHEMA, EMBED_TIMEOUT_MS, MIN_GENERATION_MS, TOP_K } from '../config.js'
import { validateCitations } from '../cite.js'
import { comparisonTable, entityEvidence, evaluationEvidence, projectSummary } from '../evidence.js'
import { factFollowUps, knownAbout } from '../facts.js'
import { HEAVY_MODES } from '../generation.js'
import { aboutGaurav, cannedReply, isFollowUp } from '../intents.js'
import { workingMemory } from '../memory.js'
import { citationMap, mentionedChunks, mentionedPages } from '../mentions.js'
import { pageNote } from '../pageContext.js'
import { COMPLEX_MAX_CHUNKS, fitBudget, gatherEvidence, planQuestion } from '../plan.js'
import { buildMessages, isDecline, taskText } from '../prompt.js'
import { embedQuery } from '../providers.js'
import { normaliseQuestion } from '../redact.js'
import { NO_MODEL_PREFIX, UNAVAILABLE_REPLY } from '../replies.js'
import {
    HIS_PROJECTS, correctQuestion, faqDecision, looksLikeNoise, namedGroups, rank, resolveRelative, sourcesOf, spellingFixes, suggest, withFaq, withOverviews,
} from '../retrieve.js'
import { orderedGroups } from '../router.js'

const SOURCE_RELATIVE = 0.85
const MAX_SOURCES = 3
// Without a model, an FAQ this close to the question is worth showing.
const NEAR_FAQ = 0.45
const NEAR = {
    en: 'The closest question Gaurav has answered is',
    hi: 'इस सवाल के सबसे नज़दीक जो जवाब साइट पर है (अंग्रेज़ी में):',
    hinglish: 'Is sawal ke sabse paas jo jawab site par hai (English mein):',
}
const POINTERS = {
    en: 'I can’t write a full answer right now: the free writing model is busy. This is a technical limit, not missing information. These pages cover it:',
    hi: 'अभी पूरा जवाब नहीं लिख सकता (मुफ़्त मॉडल व्यस्त है)। इन पेजों पर जानकारी है:',
    hinglish: 'Abhi poora jawab nahi likh sakta (free model busy hai). In pages par jaankari hai:',
}
const FROM_MODEL = ['groq', 'gemini']
// The cache only holds answers that depend on nothing but the question (D-134).
const CACHEABLE_MODES = new Set(['fact', 'explain', 'compare', 'evaluate', 'interview'])

/** The plain record of a journey entry or service the question names (no-model fallback). */
function namedRecord(index, asked, top) {
    const groups = namedGroups(index, asked)
    const chunk = top.find((c) => ['journey', 'service'].includes(c.type) && groups.has(c.group))
        || index.chunks.find((c) => ['journey', 'service'].includes(c.type) && groups.has(c.group))
    if (!chunk) return ''
    return `**${chunk.title.split(/[:(]/)[0].trim()}**: ${chunk.summary || ''}${chunk.url ? ` (${chunk.url})` : ''}`
}

/** A short or pronoun-led question that leans on the previous turn. */
function isFollowUpOf(route, turns) {
    if (!turns.length) return false
    if (route.how === 'memory' || route.how === 'clarified') return true
    return !(route.entities || []).length && isFollowUp(route.asked || '') && String(route.asked || '').split(/\s+/).length <= 8
}

/** An embedding for the question, when the shared budget and the clock allow one. */
async function embedding(turn, asked, { env, deps, index, modelGate, quotaManager, onSkip, remaining }) {
    // The network's model admission comes before the embedding too (D-134).
    if (!(await modelGate()) || !index.hasVectors || !env.geminiKey) return null
    const ticket = await quotaManager.reserve('embed', { generation: false })
    if (!ticket.ok) {
        onSkip('embed', `quota: ${ticket.reason}`)
        return null
    }
    turn.providerCalls.push('embed')
    const vector = remaining() > MIN_GENERATION_MS
        ? await (deps.embed || embedQuery)(asked, { key: env.geminiKey, fetchImpl: deps.fetchImpl, timeoutMs: Math.min(EMBED_TIMEOUT_MS, remaining() - MIN_GENERATION_MS) })
        : null
    if (!vector) onSkip('embed', 'no vector (error or timeout)')
    return vector
}

/** The evidence for this question. Returns { ranked, top, note }; sets matched, faq, plan. */
function evidenceFor(turn, { index, route, turns }, asked, vector) {
    const { mode } = route
    let note = ''
        let ranked = rank(index, asked, vector)
        turn.retrieval = ranked.mode
        let top
        if (mode === 'evaluate' || mode === 'interview') {
            // Always the profile, hiring summary, growth areas and evidence limits.
            // The role summaries the question names come out of the same budget.
            const roles = withOverviews(index, { ...ranked, top: [] }, asked, 3).top
                .filter((c) => String(c.id).startsWith('hire:') && c.id !== 'hire:overall').slice(0, 2)
            const rolesChars = roles.reduce((sum, c) => sum + Math.min(c.text.length, c.contextChars || 1000), 0)
            const base = evaluationEvidence(index, ranked, { interview: mode === 'interview', resume: /\b(resume|résumé|cv)\b/i.test(asked), maxChars: Math.max(4500, 9500 - rolesChars) })
            top = [...base.slice(0, 1), ...roles.filter((c) => !base.some((t) => t.id === c.id)), ...base.slice(1)]
            if (turn.entities.length) top = [...entityEvidence(index, turn.entities, ranked, { per: 2, maxChars: 3000 }).chunks, ...top]
            turn.matched = true
        } else if (turn.entities.length) {
            // The owner's own answer when the question is that FAQ (one named project).
            if (turn.entities.length === 1 && route.how === 'named') turn.faq = faqDecision(index, asked, vector)
            // Named or resolved projects get their own evidence, every one of them.
            // An article gets more of its sections (a summary needs them).
            const article = turn.entities.length === 1 && String(turn.entities[0]).startsWith('blog:')
            // A summary of an article covers all of it, in order (V4, D-170).
            const balanced = article && /\b(summar\w*|tl;?dr|overview|key (points|ideas|takeaways)|gist)\b/i.test(route.asked || '')
            const { chunks } = entityEvidence(index, turn.entities, ranked, { per: mode === 'compare' ? 3 : article ? 6 : 4, maxChars: mode === 'compare' ? 7600 : article ? 6400 : 5000, balanced })
            const others = ranked.top.filter((c) => !chunks.some((x) => x.id === c.id)
                && !(c.type === 'project' && c.group && !turn.entities.includes(c.group))).slice(0, 2)
            // The record a fact question is about leads, whatever the ranking (V4).
            const pinned = route.pinned || []
            top = [...pinned, ...chunks.filter((c) => !pinned.some((x) => x.id === c.id)), ...others]
            turn.matched = true
        } else {
            turn.plan = planQuestion(asked, new Set(orderedGroups(index, asked)))
            turn.faq = faqDecision(index, asked, vector, { multi: turn.plan.complex || route.facets.length > 0 })
            // The projects were asked for: an owner's answer about something else is not it.
            if (turn.faq.match && HIS_PROJECTS.test(asked) && !/project/i.test(turn.faq.match.chunk.faq?.question || '')) turn.faq = { decision: 'none', match: null }
            if (turn.faq.match) ranked = withFaq(ranked, turn.faq.match)
            if (turn.plan.complex && ranked.matched) ranked = { ...ranked, top: gatherEvidence(index, turn.plan, ranked) }
            if (ranked.matched && turn.faq.decision !== 'direct') ranked = withOverviews(index, ranked, asked, turn.plan.complex ? COMPLEX_MAX_CHUNKS : TOP_K)
            if (turn.plan.complex) ranked = { ...ranked, top: fitBudget(ranked.top) }
            // "The hackathon before TechX26" (or "before that" after one): the
            // date comparison is done here, from the entry the question names
            // or the one the previous answer was about.
            const journeyGroup = [...namedGroups(index, asked)].find((g) => g.startsWith('journey:'))
            const journey = index.chunks.filter((c) => c.type === 'journey')
            const previousTurn = isFollowUpOf(route, turns) ? [...turns].sort((a, b) => b.at - a.at)[0] : null
            const topic = journeyGroup ? journey.find((c) => c.group === journeyGroup)
                : previousTurn ? mentionedChunks(journey, previousTurn.a || '')[0] || mentionedChunks(journey, previousTurn.q || '')[0] : null
            const resolved = topic ? resolveRelative(index, topic, asked) : null
            if (resolved?.chunk) ranked = { ...ranked, top: [{ ...resolved.chunk, score: ranked.top[0]?.score || 1 }, ...ranked.top.filter((c) => c.id !== resolved.chunk.id)].slice(0, TOP_K) }
            top = ranked.top
            turn.matched = ranked.matched
            note = resolved?.note || ''
        }
    // A pay or private-life part still gets its answer: the policy note is in <task>.
    if (!turn.matched && route.facets.length) turn.matched = true
    return { ranked, top, note }
}

/** Without a model: what the records can say plainly, else an honest note. */
function plainAnswer({ index, route }, turn, asked, top) {
    const { entities } = turn
    const plain = (text) => `${NO_MODEL_PREFIX}\n\n${text}`
    if (route.factFallback) return plain(route.factFallback)
    const table = route.mode === 'compare' && entities.length >= 2 && comparisonTable(index, entities)
    if (table) return plain(table)
    const project = entities.length === 1 && projectSummary(index, entities[0])
    if (project) return plain(project)
    // A journey entry or service the question names: its own record.
    const record = namedRecord(index, asked, top)
    if (record) return plain(record)
    const { language } = route
    const faq = turn.faq?.match?.score >= NEAR_FAQ ? turn.faq.match.chunk.faq : top[0]?.faq && top[0]?.faqScore ? top[0].faq : null
    if (faq) return `${NEAR[language] || NEAR.en} “${faq.question}”\n\n${faq.answer}`
    // Else where the answer is: the best matching pages, in their own words.
    const seen = new Set()
    const pages = top.filter((c) => c.url && c.summary && !seen.has(c.url) && seen.add(c.url)).slice(0, 3)
    if (!pages.length) return UNAVAILABLE_REPLY
    return `${POINTERS[language] || POINTERS.en}\n${pages.map((c) => `- **${c.faq ? c.faq.question : c.title.split(/[:(]/)[0].trim()}**: ${c.summary} ([open](${c.url}))`).join('\n')}`
}

function fromCache(turn, hit, say) {
    turn.cached = true
    turn.provider = hit.provider
    turn.retrieval = 'cache'
    turn.matched = true
    turn.follow = hit.followUps || []
    turn.sources = hit.sources || []
    turn.citations = hit.citations || {}
    turn.entities = hit.entities || turn.entities
    turn.chunkIds = hit.chunkIds || []
    say(hit.answer)
}

/** Check what a model wrote against its sources, and choose the links to show. */
function verified(turn, index, top) {
    const text = turn.answer.slice(turn.generatedFrom)
    // Citations (D-113): the sources the answer cites, checked against what they
    // say. Without citations, link what the answer names, else the best match.
    const check = validateCitations(text, top, index.names || [])
    turn.citations = citationMap(check.valid)
    turn.flags = [...turn.flags, ...check.flags]
    if (check.cited.length) {
        turn.sources = sourcesOf(check.cited).slice(0, MAX_SOURCES)
    } else {
        const named = [...mentionedChunks(index.chunks, text), ...mentionedPages(index, text)]
        turn.sources = named.length ? sourcesOf(named).slice(0, MAX_SOURCES) : turn.sources.slice(0, 1)
    }
}

export async function answer(turn, ctx) {
    const { route, turns, index, store, question, priorQuestions, now, say, status, generate, signal } = ctx
    const { mode } = route
    const asked = correctQuestion(index, aboutGaurav(route.searchText))
    // An answer the page shaped depends on more than the question: never shared.
    const standalone = !route.composite && route.how !== 'memory' && route.how !== 'clarified' && !route.page && !isFollowUpOf(route, turns)
    const cacheKey = standalone && CACHEABLE_MODES.has(mode) && !route.facets.length
        ? `v${CACHE_SCHEMA}:${index.version}:p${ANSWER_POLICY}:${route.language}:${mode}:${normaliseQuestion(asked)}`
        : null
    const hit = cacheKey ? await store.getCache(cacheKey) : null
    if (hit && !hit.unverified) return fromCache(turn, hit, say)

    const vector = await embedding(turn, asked, ctx)
    const { ranked, top, note } = evidenceFor(turn, ctx, asked, vector)
    const { entities } = turn
    turn.chunkIds = top.map((c) => c.id || c.url)
    turn.follow = suggest({ index, ranked: { ...ranked, top }, asked: [...priorQuestions, question] })
    // About one project, article or service: follow-ups about it that its
    // records answer (V4 phase 7), not generic starters.
    // About two or three: one question on each in turn.
    if (entities.length >= 1 && entities.length <= 3) {
        const each = entities.map((e) => factFollowUps(index, e, question, priorQuestions))
        const own = [0, 1, 2].flatMap((i) => each.map((list) => list[i])).filter(Boolean)
        if (own.length) turn.follow = [...own, ...turn.follow.filter((q) => !own.includes(q))].slice(0, 3)
    }
    const best = top[0]?.score || 0
    turn.sources = sourcesOf(top.filter((c) => (c.score || 0) >= best * SOURCE_RELATIVE)).slice(0, MAX_SOURCES)

    if (!turn.matched) {
        // Nothing Gaurav has shared matches: a friendly fixed reply with
        // questions that do work, not a dead end (D-110).
        turn.intent = route.written === 'en' && looksLikeNoise(index, asked) ? 'gibberish' : 'nomatch'
        const canned = cannedReply(turn.intent, turns.filter((t) => t.intent === turn.intent).length, priorQuestions)
        turn.provider = 'canned'
        turn.sources = []
        turn.follow = canned.followUps
        say(canned.reply)
    } else if (turn.faq?.decision === 'direct' && route.language === 'en') {
        const { chunk } = turn.faq.match
        turn.provider = 'faq'
        say(chunk.faq.answer)
        turn.sources = sourcesOf([chunk, ...mentionedChunks(index.chunks, turn.answer)]).slice(0, MAX_SOURCES)
    } else {
        const conversation = route.how === 'memory' || route.how === 'clarified' || isFollowUpOf(route, turns) ? workingMemory(turns, now()) : []
        const names = route.entityNames || []
        const messages = buildMessages({
            chunks: top,
            question: route.asked,
            task: taskText({ mode, language: route.language, entities: names, facets: route.facets, list: route.list }),
            conversation,
            resolved: [route.how === 'memory' && names.length ? `The question refers to: ${names.join(', ')}.` : '', pageNote(route.page), note].filter(Boolean).join(' '),
            spelling: [...spellingFixes(index, route.searchText)].map(([from, to]) => `${from} → ${to}`),
        })
        // Judgement-heavy answers are checked before they are shown (F11); the
        // page says what is happening meanwhile.
        const verify = HEAVY_MODES.has(mode) ? (text) => validateCitations(text, top, index.names || []).flags : null
        if (verify) status(mode)
        await generate({ messages, chunks: top, mode, fallbackText: plainAnswer(ctx, turn, asked, top), verify })
    }

    const fromModel = FROM_MODEL.includes(turn.provider)
    const written = turn.answer.slice(turn.generatedFrom)
    const declined = fromModel && isDecline(written)
    if (declined) turn.intent = 'declined'
    if (declined || (turn.fallback && turn.answer === UNAVAILABLE_REPLY)) {
        // No sources (they'd point at unrelated pages), but still questions
        // that work, so a decline is never a dead end.
        turn.sources = []
        turn.follow = cannedReply('nomatch', 0, [...priorQuestions, question]).followUps
        // About one thing: say what its record does hold, and ask about that (D-244).
        const subject = entities.length === 1 ? entities[0] : null
        const known = declined && subject ? knownAbout(index, subject) : ''
        if (known) {
            say(`\n\nWhat the site does say: ${known}`)
            turn.follow = factFollowUps(index, subject, question, priorQuestions)
            turn.sources = sourcesOf(top.filter((c) => c.group === subject)).slice(0, 1)
        }
    } else if (fromModel) verified(turn, index, top)

    // Projects the answer names (a list, a ranking): usable for "the first one"
    // or "compare both" later, but never as "it" (only the question's own are).
    if (fromModel || turn.provider === 'faq') turn.mentioned = orderedGroups(index, written).filter((g) => !entities.includes(g)).slice(0, 6)
    // Only verified, complete, context-free model answers are shared (D-134).
    if (cacheKey && turn.matched && !declined && fromModel && !turn.cut && !turn.fallback && !signal.aborted && !turn.flags.length && turn.answer.trim()) {
        const { answer: text, provider, sources, follow: followUps, citations, chunkIds } = turn
        await store.setCache(cacheKey, { answer: text, provider, sources, followUps, citations, entities, chunkIds })
    }
    return undefined
}
