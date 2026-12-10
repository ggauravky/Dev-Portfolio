// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The words behind the hidden notes (D-164, D-165). Loaded only when a secret is
// found, never at boot. Public by nature: no private memories, places or details.
//
// Two different letters on purpose:
// - the chat one is a confession that slipped into the professional part of
//   the site: spontaneous, close, a little surprised at itself;
// - the 404 one is a place to come back to on a hard day: slower, softer,
//   mostly about her, not about us.

/** The chat letter: shown when the exact code is asked. */
export const CHAT_LETTER = {
    greeting: 'Hey, my favourite human 🫶🏻',
    paragraphs: [
        'Of all the things you could have asked in here, you asked the one question that makes the rest of this website feel a little less important.',
        'You know how I disappear for hours building things, fixing bugs and planning whatever comes next? Somewhere in the middle of all those busy days and late nights, you quietly became my favourite part of it all.',
        'With you, I don’t have to have everything figured out. I get to just be Gaurav. I never want to lose that feeling.',
        'On the days that feel too heavy, please remember you don’t have to carry them on your own. I’m here, for the good days, the hard ones, and all the lovely ordinary ones in between.',
        'And I’m proud of you. Even on the days you aren’t proud of yourself.',
        'If you ever forget how much you mean to me, come back and ask again. This little corner will remind you. 🌷',
    ],
    finale: 'I love you, Khushi. A little more than yesterday, and a little less than tomorrow.',
    closing: 'Always yours,',
    name: 'Gaurav',
}

/** The same letter as plain text: the server's answer and the screen-reader announcement. */
export const CHAT_NOTE = [
    CHAT_LETTER.greeting,
    ...CHAT_LETTER.paragraphs,
    CHAT_LETTER.finale,
    `${CHAT_LETTER.closing}\n${CHAT_LETTER.name} ♡`,
].join('\n\n')

/** The 404 letter: a small place to come back to. */
export const FOUND_NOTE = {
    eyebrow: 'Some things aren’t meant to be found by everyone.',
    title: '200 — Home found.',
    subtitle: 'Funny how getting lost sometimes leads you exactly where you belong.',
    paragraphs: [
        { text: 'The rest of this website is about who I’m becoming. This little corner is about the person who makes me happy to be who I already am.' },
        { text: 'You, Khushi. 🌷', accent: true },
        { text: 'If you’ve ended up here after a long day: drop your shoulders, drink some water, and be a little gentler with yourself than the day was.' },
        { text: 'You don’t have to be perfect. You don’t have to do something extraordinary every single day. You don’t even have to have it all figured out.' },
        { text: 'I love every ordinary version of you. The tired one, the sleepy one, the overthinking one, the one who laughs at her own jokes, and the one who sometimes needs to hear it just once more.' },
        { text: 'Of everything I’ve ever built, I hope the thing we’re building together turns out to be my favourite.' },
        { text: 'No deadlines. No version numbers. Just us, growing a little every day. 🫂' },
    ],
    finale: 'You are loved. On every kind of day.',
    closing: 'Your',
    name: 'Gaurav',
    footnote: 'This page will be here whenever you need it.',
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
