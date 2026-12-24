// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// "Shorter", "in Hindi", "more detail": the previous answer and its own
// evidence, reworked; no fresh search (D-134).

import { chunkById, entityEvidence } from '../evidence.js'
import { buildMessages, taskText } from '../prompt.js'
import { UNAVAILABLE_REPLY } from '../replies.js'
import { sourcesOf } from '../retrieve.js'

const MAX_SOURCES = 3

export async function transform(turn, { route, question, index, say, generate }) {
    const { previous } = route
    if (!previous) {
        say("There's no earlier answer in this conversation to rework yet. Ask a question first, and then I can shorten, simplify, translate or expand it.")
        return
    }
    turn.entities = previous.entities || []
    let chunks = (previous.chunkIds || []).map((id) => chunkById(index, id)).filter(Boolean).slice(0, 6)
    // "More detail" may need the rest of the same project's records.
    if (route.transform === 'more' && turn.entities.length) {
        const extra = entityEvidence(index, turn.entities.slice(0, 2), null, { per: 4, maxChars: 4000 }).chunks
        chunks = [...chunks, ...extra.filter((c) => !chunks.some((x) => x.id === c.id))].slice(0, 8)
    }
    turn.chunkIds = chunks.map((c) => c.id)
    const messages = buildMessages({
        chunks, question, previous,
        task: taskText({ mode: 'transform', transform: route.transform, language: route.language }),
    })
    await generate({ messages, chunks, mode: 'transform', fallbackText: UNAVAILABLE_REPLY })
    turn.sources = sourcesOf(chunks).slice(0, MAX_SOURCES)
}
