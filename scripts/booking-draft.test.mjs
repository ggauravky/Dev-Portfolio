// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// What is typed into /booknow, and whose it is (D-242).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { BOOKING_STAGES, SIGN_IN_REQUIRED } from '../src/data/bookingHelp.js'
import { clearDraft, detailsFor, emptyDetails, saveDraft } from '../src/lib/bookingDraft.ts'

const asha = { email: 'asha@example.com', name: 'Asha' }
const ravi = { email: 'ravi@example.com', name: 'Ravi' }

test('the first sign-in fills in the name, and the same account keeps what it typed', () => {
    const first = detailsFor(asha, emptyDetails('2030-01-01'))
    assert.equal(first.name, 'Asha')
    const typed = { ...first, name: 'Asha K', phone: '9876543210', projectBrief: 'A shop' }
    assert.equal(detailsFor(asha, typed), typed)
    saveDraft(typed)
    assert.deepEqual(detailsFor(asha, emptyDetails('2030-01-01')), typed)
    clearDraft()
    assert.equal(detailsFor(asha, emptyDetails('2030-01-01')).phone, '')
})

test('another account never finds someone else’s draft after leaving the page', () => {
    saveDraft({ ...detailsFor(asha, emptyDetails('2030-01-01')), phone: '9876543210' })
    const other = detailsFor(ravi, emptyDetails('2030-01-01'))
    assert.deepEqual([other.name, other.phone], ['Ravi', ''])
    clearDraft()
})

test('switching account on the open page changes an untouched name only', () => {
    const first = { ...detailsFor(asha, emptyDetails('2030-01-01')), projectBrief: 'A shop' }
    assert.deepEqual([detailsFor(ravi, first).name, detailsFor(ravi, first).projectBrief], ['Ravi', 'A shop'])
    assert.equal(detailsFor(ravi, { ...first, name: 'My Company' }).name, 'My Company')
})

test('the draft is never stored, and the pages say sign-in comes first', () => {
    assert.doesNotMatch(readFileSync(new URL('../src/lib/bookingDraft.ts', import.meta.url), 'utf8'), /(local|session)Storage/)
    assert.deepEqual(BOOKING_STAGES, ['Sign in', 'Details', 'Pay'])
    assert.match(readFileSync(new URL('../src/pages/Services.jsx', import.meta.url), 'utf8'), /\{SIGN_IN_REQUIRED\}/)
    assert.match(SIGN_IN_REQUIRED, /required to book/)
})
