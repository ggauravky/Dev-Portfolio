// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// An exact fact from the records (V4, D-170); no model.

const MAX_SOURCES = 3

export function fact(turn, { route, say }) {
    turn.answerSource = 'fact'
    turn.provider = 'template'
    say(route.answer.text)
    turn.sources = route.answer.sources.slice(0, MAX_SOURCES)
    turn.follow = route.answer.followUps
    turn.entities = route.answer.entities
    turn.matched = true
}
