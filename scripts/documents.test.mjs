// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The documents that open in the popup (D-238): every file is there, the copy
// on screen is light, and the letter with a home address stays off the pages.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { DOCUMENTS, documentOf } from '../src/data/documents.js'
import { EDUCATION, NOW } from '../src/data/aboutData.js'
import { journeyData } from '../src/data/journeyData.js'

const bytes = (src) => statSync(new URL(`../public${src}`, import.meta.url)).size
const ours = journeyData.flatMap((e) => [e.coverImage, ...(e.images ?? []), e.certificateUrl]).filter((src) => src?.startsWith('/images/'))
const linked = [...NOW.flatMap((row) => row.links ?? []), ...EDUCATION.map((row) => row.link)].filter((link) => link?.document)

test('every document and Journey photo has its original, a light view and a small picture', () => {
    for (const src of new Set([...Object.keys(DOCUMENTS), ...ours])) {
        const { view, thumb } = documentOf(src)
        assert.ok(bytes(src) > 0, src)
        assert.ok(bytes(view) < 400 * 1024, `${view} is ${bytes(view)} bytes`)
        // The Admission certificate on About is a text link, with no picture.
        if (ours.includes(src)) assert.ok(bytes(thumb) < 60 * 1024, `${thumb} is ${bytes(thumb)} bytes`)
    }
})

test('the About documents open in the popup, and Ashoksoft has both on Journey', () => {
    assert.equal(linked.length, 3)
    for (const { href, label } of linked) assert.equal(DOCUMENTS[href]?.label, label)
    const entry = journeyData.find((e) => e.organization === 'Ashoksoft Technologies')
    const labels = [...entry.images, entry.certificateUrl].map((src) => documentOf(src).label)
    assert.deepEqual(labels, ['Offer letter', 'Completion certificate'])
})

test('no page uses the offer letter that shows a home address', () => {
    for (const file of ['journeyData.js', 'aboutData.js', 'documents.js']) {
        assert.doesNotMatch(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'), /ashokshoft\.png/, file)
    }
})
