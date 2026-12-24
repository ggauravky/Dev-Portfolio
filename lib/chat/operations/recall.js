// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// "What did I ask first?": exact, from this visitor's own stored turns of this
// conversation, read for this request; no model.

import { nameOf } from '../evidence.js'
import { starterFollowUps } from '../intents.js'
import { loadRecall, recallAnswer } from '../memory.js'

export async function recall(turn, { route, store, sessionId, owner, turns, index, priorQuestions, say }) {
    const data = await loadRecall(route.convo, { store, sessionId, owner, recent: turns })
    const result = recallAnswer(route.convo, data, { nameOf: (g) => nameOf(index, g), lang: route.language })
    say(result.text)
    turn.entities = result.entities
    turn.follow = starterFollowUps(priorQuestions, priorQuestions.length)
}
