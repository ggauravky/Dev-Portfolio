// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How the Journey page reads its entries (D-251). Plain functions, so the image
// script and the tests use the same rules as the page.
import { DOCUMENTS } from '../data/documents.js'

// The page's groups, and the categories of the data in each.
export const GROUPS = {
    Events: ['Community Events', 'Conferences', 'Startup Events', 'Workshops'],
    Hackathons: ['Hackathons'],
    'Open source': ['Open Source'],
    Learning: ['Academic Programs', 'Certifications', 'Education'],
    Internships: ['Internships'],
}

/** The group of a category, or of a group's own name. An old ?category= link still works. */
export const groupOf = (name) => Object.keys(GROUPS).find((group) => group === name || GROUPS[group].includes(name)) ?? null

const pictures = (entry) => [...new Set([...(entry.images ?? []), entry.coverImage, entry.certificateUrl].filter((src) => src?.startsWith('/images/')))]
/** The pictures that are not a certificate or a letter. */
export const photosOf = (entry) => pictures(entry).filter((src) => !DOCUMENTS[src])
export const documentsOf = (entry) => pictures(entry).filter((src) => DOCUMENTS[src])
/** Two photos or more: the entry shows them large. */
export const isBig = (entry) => photosOf(entry).length > 1

/** The entry's picture in the strip: a small square copy, made by scripts/generate-image-variants.js. */
export const stripPhotoOf = (entry) => (photosOf(entry).includes(entry.coverImage) ? entry.coverImage : photosOf(entry)[0])
export const stripCopy = (src) => src.replace(/\.(png|jpe?g)$/i, '-96.webp')

/** The first sentence, or two short ones, and the rest. Always whole sentences. */
export function briefOf(text = '') {
    const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z])/)
    const count = sentences.length > 1 && sentences[0].length + sentences[1].length < 200 ? 2 : 1
    return [sentences.slice(0, count).join(' '), sentences.slice(count).join(' ')]
}

/**
 * Photos side by side at one height, each in its own shape. Up to `per` in a row;
 * a row that must be shorter comes first, and a photo alone in its row is the
 * widest one that can be. Returns each photo's share of its row, and the row's gaps.
 */
export function rowsOf(ratios, per) {
    const rows = Math.ceil(ratios.length / per)
    let counts = Array.from({ length: rows }, (_, i) => Math.floor(ratios.length / rows) + (i >= rows - (ratios.length % rows) ? 1 : 0))
    if (per === 2 && ratios.length % 2) {
        const alone = ratios.reduce((best, ratio, i) => (i % 2 === 0 && ratio > ratios[best] ? i : best), 0)
        counts = counts.map((_, row) => (row === alone / 2 ? 1 : 2))
    }
    let from = 0
    return counts.flatMap((count) => {
        const row = ratios.slice(from, from += count)
        const sum = row.reduce((a, b) => a + b, 0)
        return row.map((ratio) => ({ share: ratio / sum, gaps: count - 1 }))
    })
}
