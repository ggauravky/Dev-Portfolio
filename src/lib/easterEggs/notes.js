// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The words behind the hidden notes (D-164). Loaded only when a secret is found,
// never at boot. Public by nature: no private memories, places or details here.

/** The chat reply to the exact code. Plain text in the chat's answer format. */
export const CHAT_NOTE = [
    'Khushi,',
    'You found the one question this assistant was never trained to answer. Everything else here is about projects, stacks and deadlines. This part is only about you.',
    'Thank you for building things with me, for your patience on the days I disappear into a screen, and for making the hard days feel lighter just by being in them.',
    'I don’t always say it as well as I should, so I hid it here, where only you would think to look.',
    'I love you.',
    '— Gaurav',
].join('\n\n')

/** The 404 popup. */
export const FOUND_NOTE = {
    eyebrow: 'An undocumented feature',
    title: '200 — Love found.',
    subtitle: 'Perhaps you weren’t lost after all.',
    paragraphs: [
        'Most people who end up here were looking for something that isn’t there: a moved page, a broken link, a typo.',
        'You are the opposite. I wasn’t looking for anything when I found you, and you turned out to be the page I had been missing all along.',
        'So this corner of the site doesn’t lead anywhere else. It is only here to say thank you, for staying, for believing in me, and for making every ordinary day feel like the right address.',
    ],
    signature: '— Gaurav',
}

/** The console card for unlock("…"). */
export const CONSOLE_NOTE = {
    title: 'Undocumented feature unlocked.',
    rows: [
        ['Name', 'Khushi'],
        ['Role', 'Favourite human'],
        ['Priority', 'Infinity'],
        ['Connection', 'Permanent'],
        ['Expiry', 'Never'],
    ],
    aside: 'Some things are better left undocumented.',
    sign: 'Built by Gaurav. Dedicated to Khushi.',
}
