// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Fixed texts the assistant says without a model (D-237).

export const RESTING_REPLY = "The assistant is resting right now. Everything it knows is on the site: try Projects, Journey or Services, or email Gaurav at gaurav.ky.work@gmail.com."
export const UNAVAILABLE_REPLY = "The assistant's writing model is temporarily unavailable (its shared free-tier limits are used up or a provider is down), so I can't write that answer right now. This is a technical limit, not missing information: please try again in a few minutes."
export const NO_MODEL_PREFIX = 'The assistant’s writing model is unavailable right now, so here is the plain record instead:'

const PLATFORM_NAMES = {
    instagram: 'Instagram', x: 'X (Twitter)', linkedin: 'LinkedIn', github: 'GitHub', leetcode: 'LeetCode', gfg: 'GeeksforGeeks',
    phone: 'phone number', email: 'email', facebook: 'Facebook', youtube: 'YouTube', telegram: 'Telegram', discord: 'Discord', snapchat: 'Snapchat',
}
export const CONTACT_FOLLOW_UPS = [
    'Is he available for internships or work?',
    "What's in the Full Stack Development service, and what does it cost?",
    'Where has Gaurav worked?',
]

/** A profile as a short, tappable link: "[@ggauravky](https://instagram.com/ggauravky)". */
function profileLink(p) {
    if (p.id === 'email') return `[${p.value}](mailto:${p.value})`
    if (p.id === 'phone') return `[${p.value}](tel:${p.value.replace(/\s+/g, '')})`
    const handle = p.url.replace(/\/+$/, '').split('/').pop()
    return `[${['instagram', 'x'].includes(p.id) ? '@' : ''}${handle}](${p.url})`
}

/**
 * Where to reach Gaurav, from the profiles the site itself lists (the ⌘K
 * palette, D-110). The asked platform comes first; one he doesn't list is
 * said plainly, never invented. No model call.
 */
export function contactReply(profiles, platform = 'all') {
    const row = (p) => `- **${p.label}**: ${profileLink(p)}`
    const asked = profiles.find((p) => p.id === platform)
    const others = profiles.filter((p) => p !== asked)
    const close = 'For work or hiring, email is the quickest way to reach him: [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).'
    if (!profiles.length) return 'You can reach Gaurav by email: [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).'
    if (asked) {
        // Not bold: a bold URL isn't turned into a link.
        return `Gaurav’s ${PLATFORM_NAMES[platform] || asked.label}: ${profileLink(asked)}\n\nOther ways to find him:\n${others.map(row).join('\n')}\n\n${close}`
    }
    if (platform !== 'all' && PLATFORM_NAMES[platform]) {
        return `Gaurav doesn’t list a ${PLATFORM_NAMES[platform]} account on the site. Here’s where you can find him:\n${profiles.map(row).join('\n')}\n\n${close}`
    }
    return `Here’s where you can find Gaurav:\n${profiles.map(row).join('\n')}\n\n${close}`
}
