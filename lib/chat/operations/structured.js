// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Counts, filters and lists: computed in code from the structured records and
// described in the visitor's language (D-136), never estimated or reworded.

import { UNAVAILABLE_REPLY } from '../replies.js'
import { sourcesOf } from '../retrieve.js'
import { describeResult, runQuery } from '../structured.js'

const MAX_SOURCES = 3

export function structured(turn, { route, index, say }) {
    const result = runQuery(index.records, route.query)
    turn.answerSource = 'structured'
    turn.provider = 'template'
    say(result ? describeResult(result, route.language) : UNAVAILABLE_REPLY)
    const items = (result?.items || []).filter((r) => r.url)
    turn.sources = sourcesOf(items.slice(0, MAX_SOURCES).map((r) => ({ url: r.url, title: r.name || r.title, type: r.group ? 'project' : 'about' })))
    turn.entities = result?.entities || []
    turn.matched = true
}
