// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The build places one <main> inside each #root shell. Keep <noscript> article
// bodies and the bootstrap scripts outside these checks.
export function staticShell(html) {
    return html.match(/<div id="root"><div[^>]*\bid="(?:home|route)-shell"[^>]*>.*?(<main\b[\s\S]*?<\/main>)/s)?.[1] || ''
}

const decode = (text) => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()

export function shellContentProblems(shell) {
    if (!shell) return ['missing prerendered shell']
    const problems = []
    const heading = shell.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || ''
    if (!textOf(heading)) problems.push('missing or empty shell heading')
    const lede = shell.match(/<p\b[^>]*class="(?:pg-lede|ds-page-head__lead|hm-hero__lead)"[^>]*>([\s\S]*?)<\/p>/)
    if (!lede || !textOf(lede[1])) problems.push('missing or empty shell introduction (pg-lede, project lede, or home lede)')

    // Detect bare template values in shell text and links. Preserve ordinary
    // prose about these terms and skip inline code and code blocks.
    const prose = shell.replace(/<!--[^]*?-->|<(pre|code|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    if (/(?:^|>)\s*(?:(?:undefined|null|NaN|[+-]?Infinity)\s*)+(?=<|$)/.test(prose)) {
        problems.push('unresolved template placeholder in shell text')
    }
    for (const [, target] of shell.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
        if (!target.trim() || /(?:^|[:/])(?:undefined|null)(?:$|[/?#])/.test(target)) problems.push(`invalid shell link or image source: "${target}"`)
    }

    return problems
}
