import test from 'node:test'
import assert from 'node:assert/strict'
import { bottomBand, intersectsBand } from '../src/lib/floatInsets.js'

test('no floats: no band', () => {
    assert.equal(bottomBand([]), null)
    assert.equal(bottomBand(undefined), null)
    assert.equal(bottomBand([null]), null)
})

test('the resting Ask pill reserves 16 + 48 + 16 = 80px', () => {
    assert.equal(bottomBand([{ offset: 16, height: 48, gap: 16 }]), 80)
})

test('the safe-area inset is part of the offset', () => {
    assert.equal(bottomBand([{ offset: 16 + 34, height: 48, gap: 16 }]), 114)
})

test('the tallest float wins', () => {
    assert.equal(bottomBand([
        { offset: 16, height: 48, gap: 16 },
        { offset: 0, height: 120, gap: 8 },
    ]), 128)
})

test('fractional px round up so nothing is clipped', () => {
    assert.equal(bottomBand([{ offset: 16.4, height: 48, gap: 16 }]), 81)
})

test('unrendered or invalid entries are ignored; negative offset and gap clamp to 0', () => {
    assert.equal(bottomBand([{ offset: 16, height: 0, gap: 16 }]), null)
    assert.equal(bottomBand([{ offset: NaN, height: 48, gap: 16 }]), null)
    assert.equal(bottomBand([{ offset: -20, height: 48, gap: -4 }]), 48)
    assert.equal(bottomBand([{ offset: 16, height: 48 }]), 64)
})

test('intersectsBand: boxes reaching into the band', () => {
    const vh = 800
    assert.equal(intersectsBand({ top: 700, bottom: 740 }, vh, 80), true) // under the pill
    assert.equal(intersectsBand({ top: 680, bottom: 720 }, vh, 80), false) // ends at the band's edge
    assert.equal(intersectsBand({ top: 100, bottom: 721 }, vh, 80), true) // tall box reaching in
    assert.equal(intersectsBand({ top: 810, bottom: 850 }, vh, 80), false) // below the fold
    assert.equal(intersectsBand({ top: -50, bottom: -10 }, vh, 80), false) // above the fold
    assert.equal(intersectsBand({ top: 700, bottom: 740 }, vh, 0), false) // no band
    assert.equal(intersectsBand({ top: 700, bottom: 700 }, vh, 80), false) // empty box
})
