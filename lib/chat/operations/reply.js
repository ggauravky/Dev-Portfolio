// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Small talk, unsafe input and other fixed replies: no model call.

export function reply(turn, { route, say }) {
    turn.follow = route.followUps || []
    say(route.reply)
}
