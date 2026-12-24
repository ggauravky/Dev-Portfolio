// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Several tasks in one message (D-136): the parts answered in code come first;
// the parts that need a model were merged into one answer, which then runs
// through the normal path (uncached). Returns that route, or null when the
// whole message is answered here.

import { nameOf } from '../evidence.js'
import { coverageNote, loadRecall, loadSummary, plainSummary, recallAnswer } from '../memory.js'
import { contactReply } from '../replies.js'
import { describeResult, runQuery } from '../structured.js'

export async function composite(turn, { route, store, sessionId, owner, turns, index, timeZone, now, say }) {
    const lang = route.language
    const sections = []
    const add = (groups) => { turn.entities = [...new Set([...turn.entities, ...(groups || [])])] }
    for (const part of route.fixed) {
        if (part.op === 'contact') sections.push(contactReply(index.profiles || [], part.platform))
        else if (part.op === 'structured') {
            const result = runQuery(index.records, part.query)
            if (result) { sections.push(describeResult(result, lang)); add(result.entities) }
        } else if (part.op === 'recall') {
            const data = await loadRecall(part.convo, { store, sessionId, owner, recent: turns })
            sections.push(recallAnswer(part.convo, data, { nameOf: (g) => nameOf(index, g), lang }).text)
        } else if (part.op === 'summary-plain') {
            const { today } = part.convo
            const { turns: chosen, total } = await loadSummary({ store, sessionId, owner, today, timeZone, now: now() })
            const note = coverageNote({ covered: Math.min(chosen.length, 60), total: Math.max(total, chosen.length), today, lang })
            sections.push(`${plainSummary(chosen, { today, lang })}\n\n${note}`)
        } else if (part.op === 'fact') {
            sections.push(part.answer.text)
            add(part.answer.entities)
            turn.sources = [...turn.sources, ...part.answer.sources]
            turn.follow = part.answer.followUps
        } else if (part.op === 'clarify') {
            sections.push(part.reply)
            turn.clarify = { choices: part.choices }
            turn.pending = part.pending
        } else if (part.reply) sections.push(part.reply)
    }
    say(sections.join('\n\n'))
    turn.answerSource = 'composite'
    turn.provider = 'template'
    if (!route.generative) return null
    say('\n\n')
    turn.generatedFrom = turn.answer.length
    if (route.generative.op === 'answer') add(route.generative.entities)
    return { ...route.generative, composite: true }
}
