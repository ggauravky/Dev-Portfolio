// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Matching for the search dialog. Exact matches first; a typo is forgiven only
// when nothing matches exactly, so correct words never bring in noise.

export type SearchEntry = {
    id: string
    title: string
    category: string
    desc?: string
    type: 'internal' | 'external' | 'action'
    url?: string
    actionId?: string
    priority?: number
    aliases?: string[]
    keywords?: string[]
}

export type SearchGroup = { category: string; items: SearchEntry[] }

const MAX_RESULTS = 40
const SERVICES = 'Services'

const SHORTHAND: Record<string, string> = {
    js: 'javascript', es6: 'javascript', ts: 'typescript', py: 'python', python3: 'python',
    reactjs: 'react', nextjs: 'next.js', nodejs: 'node.js', expressjs: 'express', tailwindcss: 'tailwind',
    mongo: 'mongodb', postgres: 'postgresql', psql: 'postgresql', pg: 'postgresql',
    amazon: 'aws', html5: 'html', css3: 'css',
}

const FILLER = new Set(['a', 'an', 'the', 'my', 'your', 'to', 'of', 'for', 'in', 'with', 'and'])

// Words that show someone wants to hire: the four services come first.
const HIRE_WORDS = ['price', 'pricing', 'prices', 'cost', 'costs', 'book', 'booking', 'hire', 'hiring', 'quote', 'rates']

// "react projects" means projects that use React.
const CATEGORY_WORDS: Record<string, string> = {
    project: 'Projects', projects: 'Projects', skill: 'Skills', skills: 'Skills', service: SERVICES, services: SERVICES,
    blog: 'Blog', article: 'Blog', articles: 'Blog', post: 'Blog', posts: 'Blog', page: 'Pages', pages: 'Pages',
}

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}.+#]+/u).filter(Boolean)

export const queryWords = (query: string) => {
    const all = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const useful = all.filter((word) => !FILLER.has(word))
    return useful.length ? useful : all
}

/** True when the two words differ by one letter added, dropped, changed or swapped with its neighbour. */
export function oneTypo(a: string, b: string): boolean {
    if (Math.abs(a.length - b.length) > 1) return false
    let start = 0
    while (start < a.length && a[start] === b[start]) start += 1
    let endA = a.length
    let endB = b.length
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA -= 1; endB -= 1 }
    const restA = a.slice(start, endA)
    const restB = b.slice(start, endB)
    if (restA.length <= 1 && restB.length <= 1) return true
    return restA.length === 2 && restB.length === 2 && restA[0] === restB[1] && restA[1] === restB[0]
}

/** A typo in the word, or in the part of a longer word typed so far. */
const nearWord = (typed: string, word: string) =>
    [typed.length - 1, typed.length, typed.length + 1].some((length) => length <= word.length && oneTypo(typed, word.slice(0, length)))
    || oneTypo(typed, word)

function scoreWord(entry: SearchEntry, word: string, typos: boolean): number {
    const title = entry.title.toLowerCase()
    const titleWords = wordsOf(entry.title)
    const terms = [...(entry.keywords ?? []), ...(entry.aliases ?? [])].map((term) => term.toLowerCase())

    if (typos) {
        if (word.length < 4) return 0
        if (titleWords.some((candidate) => nearWord(word, candidate))) return 30
        return terms.some((term) => wordsOf(term).some((candidate) => nearWord(word, candidate))) ? 24 : 0
    }

    if (title === word) return 100
    if (title.startsWith(word)) return 92
    if (titleWords.some((candidate) => candidate.startsWith(word))) return 84
    if (word.length < 2) return 0
    if (terms.includes(word)) return 82
    if (titleWords.length > 1 && titleWords.map((candidate) => candidate[0]).join('').startsWith(word)) return 78
    if (terms.some((term) => wordsOf(term).some((candidate) => candidate.startsWith(word)))) return 66
    if (CATEGORY_WORDS[word] === entry.category) return 55
    if (word.length < 3) return 0
    if (title.includes(word)) return 50
    if (terms.some((term) => term.includes(word))) return 45
    return wordsOf(entry.desc ?? '').some((candidate) => candidate.startsWith(word)) ? 35 : 0
}

function scoreEntry(entry: SearchEntry, words: string[], typos: boolean, every: boolean): number {
    const scores = words.map((word) => {
        const score = scoreWord(entry, word, typos)
        return SHORTHAND[word] ? Math.max(score, scoreWord(entry, SHORTHAND[word], typos)) : score
    })
    if (every ? scores.includes(0) : scores.every((score) => score === 0)) return 0
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
    return average * (1 + (entry.priority ?? 50) / 350)
}

const isHireWord = (word: string) => word.length >= 4 && HIRE_WORDS.some((candidate) => candidate.startsWith(word))

/** The entries for a query, best first. */
export function searchEntries(query: string, entries: SearchEntry[]): SearchEntry[] {
    const words = queryWords(query)
    if (!words.length) return []
    const wantsToHire = words.some(isHireWord)
    const whole = query.trim().toLowerCase()
    const run = (typos: boolean, every: boolean) => entries
        .map((entry) => {
            if (entry.title.toLowerCase() === whole) return { entry, score: 2000 }
            if (wantsToHire && entry.category === SERVICES) return { entry, score: 1000 }
            return { entry, score: scoreEntry(entry, words, typos, every) }
        })
        .filter((result) => result.score > 0)
        .sort((a, b) => b.score - a.score)

    let found = run(false, true)
    if (!found.length) found = run(true, true)
    if (!found.length && words.length > 1) found = run(false, false)
    return found.slice(0, MAX_RESULTS).map((result) => result.entry)
}

/** Groups in the order their best entry ranks, so the best match is always the first row. */
export function groupEntries(entries: SearchEntry[]): SearchGroup[] {
    const groups = new Map<string, SearchEntry[]>()
    for (const entry of entries) groups.set(entry.category, [...(groups.get(entry.category) ?? []), entry])
    return [...groups].map(([category, items]) => ({ category, items }))
}

/** The part of a title the query matched, as [before, match, after]. */
export function matchedPart(title: string, query: string): [string, string, string] | null {
    const lower = title.toLowerCase()
    for (const word of queryWords(query)) {
        for (const candidate of [word, SHORTHAND[word]]) {
            const at = candidate ? lower.indexOf(candidate) : -1
            if (candidate && at !== -1) return [title.slice(0, at), title.slice(at, at + candidate.length), title.slice(at + candidate.length)]
        }
    }
    return null
}
