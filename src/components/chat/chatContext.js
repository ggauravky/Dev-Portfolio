// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What the chat is about (D-156): the project, article or service a visitor
// is reading, or the one they chose with "Ask about this". Only its path goes
// to the server, which checks it against its own index (lib/chat/pageContext.js);
// the label is for this screen only and is never sent.

const KINDS = [
    { re: /^\/projects\/[^/]+$/, kind: 'project' },
    { re: /^\/blog\/[^/]+$/, kind: 'article' },
    { re: /^\/services\/[^/]+$/, kind: 'service' },
]

export const cleanPath = (pathname = '') => String(pathname).split(/[?#]/)[0].replace(/\/+$/, '') || '/'

/** The kind of page a path is ('project' | 'article' | 'service'), or ''. */
export function kindOf(pathname) {
    const path = cleanPath(pathname)
    return KINDS.find((k) => k.re.test(path))?.kind || ''
}

/**
 * A context for a page, or null when the page is not one thing (a list page,
 * Home, About). `label` falls back to the page's own heading.
 */
export function contextFor(pathname, label = '') {
    const path = cleanPath(pathname)
    const kind = kindOf(path)
    if (!kind) return null
    const heading = typeof document !== 'undefined' ? document.querySelector('main h1')?.textContent?.trim() : ''
    const name = String(label || heading || '').replace(/\s+/g, ' ').trim()
    return { path, kind, label: name || path.split('/').pop().replace(/-/g, ' ') }
}

/**
 * Questions to start with, about the thing itself. Each is answered from its
 * own records (V4, D-172): the exact ones (author, sources, figures, team,
 * stack, price) in code on the server, the rest by the model from the page's
 * own evidence. A figure or team the page doesn't have gets a plain "none".
 */
export function startersFor(context) {
    if (!context) return []
    if (context.kind === 'article') {
        return ['Summarize this article', 'Explain Figure 1', 'What sources does it cite?', 'Who wrote this article?']
    }
    if (context.kind === 'service') {
        return ['What does this service include?', 'What does this service cost?', 'How long does this service take?', 'Is this service right for my project?']
    }
    return ['Explain this project', 'Who worked on this project?', 'What technologies are used here?', 'How does this project work under the hood?']
}

/** The start screen's heading for a context. */
export function headingFor(context) {
    if (!context) return 'What would you like to know about Gaurav’s work?'
    // A long title (most articles) is already in the bar above; the heading
    // names the kind instead, so it stays a two-line question.
    return context.label.length > 28
        ? `What would you like to know about this ${context.kind}?`
        : `What would you like to know about ${context.label}?`
}
