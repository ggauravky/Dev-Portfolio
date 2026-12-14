// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { siteStatus } from '../src/data/siteStatus.js'
import { RECRUITER_INTRO } from '../src/lib/recruiter.js'

// The build places one <main> inside each #root shell. Keep <noscript> article
// bodies and the bootstrap scripts outside these checks.
export function staticShell(html) {
    return html.match(/<div id="root"><div[^>]*\bid="(?:home|route)-shell"[^>]*>.*?(<main\b[\s\S]*?<\/main>)/s)?.[1] || ''
}

const decode = (text) => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()

export function shellContentProblems(shell, route) {
    if (!shell) return ['missing prerendered shell']
    const problems = []
    const heading = shell.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || ''
    if (!textOf(heading)) problems.push('missing or empty shell heading')
    const lede = shell.match(/<p\b[^>]*class="(?:pg-lede|pj-lede|case-lede|hh__lede|rv-role)"[^>]*>([\s\S]*?)<\/p>/)
    if (!lede || !textOf(lede[1])) problems.push('missing or empty shell introduction (pg-lede, project lede, home lede or recruiter role)')

    // Detect bare template values in shell text and links. Preserve ordinary
    // prose about these terms and skip inline code and code blocks.
    const prose = shell.replace(/<!--[^]*?-->|<(pre|code|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    if (/(?:^|>)\s*(?:(?:undefined|null|NaN|[+-]?Infinity)\s*)+(?=<|$)/.test(prose)) {
        problems.push('unresolved template placeholder in shell text')
    }
    for (const [, target] of shell.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
        if (!target.trim() || /(?:^|[:/])(?:undefined|null)(?:$|[/?#])/.test(target)) problems.push(`invalid shell link or image source: "${target}"`)
    }

    if (route === '/recruiter') {
        const role = shell.match(/<dt>Latest role<\/dt>\s*<dd>([^<]*)<span[^>]*>([^<]*)<\/span><\/dd>/)
        if (!role || textOf(role[1]) !== RECRUITER_INTRO.latestRole || textOf(role[2]) !== RECRUITER_INTRO.latestPeriod) {
            problems.push('Latest role and period must match the recruiter data')
        }
        if (/<dt>Current role<\/dt>/.test(shell)) problems.push('obsolete Current role label')
        const links = [...shell.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(([, target]) => decode(target))
        for (const url of [`mailto:${siteStatus.email}`, siteStatus.resumeUrl, siteStatus.links.github, siteStatus.links.linkedin]) {
            if (!links.includes(url)) problems.push(`missing recruiter link from siteStatus: ${url}`)
        }
    }
    return problems
}
