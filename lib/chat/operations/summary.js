// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The whole conversation (or today's), read in bounded pages and compacted.
// The coverage line is written here, not by the model.

import { compactHistory, coverageNote, loadSummary, plainSummary } from '../memory.js'
import { buildMessages, taskText } from '../prompt.js'
import { NO_MODEL_PREFIX } from '../replies.js'

export async function summary(turn, { route, question, store, sessionId, owner, timeZone, now, say, generate }) {
    const { today } = route.convo
    const lang = route.language
    const { turns: chosen, total } = await loadSummary({ store, sessionId, owner, today, timeZone, now: now() })
    const compact = compactHistory(chosen)
    const note = coverageNote({ covered: compact.covered, total: Math.max(total, chosen.length), dropped: compact.dropped, today, lang })
    const plain = plainSummary(chosen, { today, lang })
    if (chosen.length < 2) {
        say(chosen.length ? `${plain}\n\n${note}` : plain)
    } else {
        turn.answerSource = 'summary'
        const messages = buildMessages({ question, task: taskText({ mode: 'summary', language: lang }), conversation: compact.conversation })
        await generate({ messages, chunks: [], mode: 'summary', fallbackText: `${NO_MODEL_PREFIX}\n\n${plain}` })
        say(`\n\n${note}`)
    }
    turn.entities = [...new Set(chosen.flatMap((t) => t.entities || []))].slice(0, 8)
}
