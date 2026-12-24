// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Unclear question: ask, with choices to press, and keep the original question
// for the reply (D-134).

export function clarify(turn, { route, say }) {
    say(route.reply)
    turn.clarify = { choices: route.choices }
    turn.pending = route.pending
    turn.follow = route.choices.slice(0, 4)
}
