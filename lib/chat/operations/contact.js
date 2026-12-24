// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Profiles and how to reach him, from the site's own list (D-110).

import { CONTACT_FOLLOW_UPS, contactReply } from '../replies.js'

export function contact(turn, { route, index, say }) {
    say(contactReply(index.profiles || [], route.platform))
    turn.sources = [{ title: 'About', url: '/about', type: 'about' }]
    turn.follow = CONTACT_FOLLOW_UPS
}
