// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The tab's title and icon while the 404 note is open (D-164), and their exact
// restoration. The original <link rel="icon"> nodes are detached and put back
// in place (attributes untouched); the heart is one data: URI SVG, so there is
// no request and CSP's img-src data: covers it. Canonical, OG, Twitter and
// JSON-LD are never touched.

export const TAB_TITLE = 'A little corner for Khushi ♡'

const HEART_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
    + '<path fill="#E3A3AD" d="M12 20.6c-.3 0-.6-.1-.8-.3C7.4 17.1 3 13.4 3 8.9 3 6.2 5.1 4 7.7 4c1.7 0 3.2.9 4.3 2.3C13.1 4.9 14.6 4 16.3 4 18.9 4 21 6.2 21 8.9c0 4.5-4.4 8.2-8.2 11.4-.2.2-.5.3-.8.3Z"/>'
    + '</svg>'
const HEART_HREF = `data:image/svg+xml,${encodeURIComponent(HEART_SVG)}`

/** Applies the tab change and returns an idempotent restore(). */
export function applyTabTheme(doc = document) {
    const head = doc.head
    const savedTitle = doc.title
    const saved = [...head.querySelectorAll('link[rel~="icon"]')].map((node) => ({
        node,
        parent: node.parentNode,
        next: node.nextSibling,
    }))
    saved.forEach(({ node }) => node.remove())

    const heart = doc.createElement('link')
    heart.rel = 'icon'
    heart.type = 'image/svg+xml'
    heart.href = HEART_HREF
    heart.setAttribute('data-found', '')
    head.appendChild(heart)
    doc.title = TAB_TITLE

    let restored = false
    return function restore() {
        if (restored) return
        restored = true
        heart.remove()
        // Back in their original places, in their original order.
        for (let i = saved.length - 1; i >= 0; i -= 1) {
            const { node, parent, next } = saved[i]
            const target = parent || head
            if (next && next.parentNode === target) target.insertBefore(node, next)
            else target.appendChild(node)
        }
        // Only undo our own title: if the page set a new one meanwhile, keep it.
        if (doc.title === TAB_TITLE) doc.title = savedTitle
    }
}
