// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The page a mistyped address most likely meant, for the 404. No React and no
// data here: the static 404 loads this file too.

export type PageEntry = {
    path: string
    title: string
    /** Other words people type for it. */
    also?: string
}

const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** How many letters to add, drop or change to turn `a` into `b`. */
function edits(a: string, b: string): number {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i)
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i]
        for (let j = 1; j <= b.length; j += 1) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
        }
        row = next
    }
    return row[b.length]
}

/** The address as text, short enough to show. A broken %-code stays as typed. */
export function readablePath(pathname: string): string {
    let text = pathname
    try {
        text = decodeURIComponent(pathname)
    } catch {
        // Shown as typed.
    }
    return text.length > 120 ? `${text.slice(0, 119)}…` : text
}

export function closestPage(pathname: string, pages: PageEntry[]): PageEntry | null {
    const parts = readablePath(pathname).toLowerCase().replace(/\.(html?|php|aspx?)$/, '').split('/').filter(Boolean)
    const typed = parts.at(-1) ?? ''
    if (typed.length < 2) return null
    const typedWords = words(typed)

    let best: PageEntry | null = null
    let bestScore = 1
    for (const page of pages) {
        const slug = (page.path.split('/').at(-1) ?? '').replace('#', '')
        const far = edits(typed, slug) / Math.max(typed.length, slug.length)
        const named = words(`${slug} ${page.title} ${page.also ?? ''}`)
        // Every typed word is in the page's name: good, but behind a near-exact address.
        const inName = typedWords.length > 0 && typedWords.every((word) => named.includes(word))
        // One of the page's other names, exactly: "portfolio" is the project list.
        const otherName = words(page.also ?? '').includes(typed)
        const score = Math.min(otherName ? 0.1 : 1, far <= 0.34 ? far : 1, inName ? 0.35 + named.length / 1000 : 1)
        if (score < bestScore) {
            best = page
            bestScore = score
        }
    }
    // An unknown project or note: its list is the closest thing.
    return best ?? (parts.length > 1 ? pages.find((page) => page.path === `/${parts[0]}`) ?? null : null)
}
