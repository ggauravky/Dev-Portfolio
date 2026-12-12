// D-181: one CopyEmail everywhere, and the CSS contract that keeps the
// address and its button on one optical centre line. A browser check measured
// the result (glyph-centre offset <= 0.5px at every placement); this guards
// the rules that produce it. Run: node --test scripts/copy-email.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const css = read('src/components/ui/ui.css')
const block = (sel) => {
    const i = css.indexOf(`${sel} {`)
    assert.ok(i >= 0, `${sel} rule exists`)
    return css.slice(i, css.indexOf('}', i))
}

test('the row centres its items and wraps instead of shrinking', () => {
    const b = block('.copy-email')
    assert.match(b, /display:\s*flex/)
    assert.match(b, /align-items:\s*center/)
    assert.match(b, /flex-wrap:\s*wrap/)
    assert.match(b, /--copy-h:\s*\d+px/)
    // The old bug: baseline alignment mixed with a centred button.
    assert.doesNotMatch(b, /align-items:\s*baseline/)
})

test('address box and button share one height token, at two-class specificity', () => {
    const link = block('.copy-email .copy-email__link')
    const btn = block('.copy-email .copy-email__btn')
    assert.match(link, /min-height:\s*var\(--copy-h\)/)
    assert.match(link, /align-items:\s*center/)
    assert.match(btn, /height:\s*var\(--copy-h\)/)
    assert.match(btn, /flex:\s*none/)
})

test('the faces stack in one cell, so Copy/Copied never changes the width', () => {
    assert.match(block('.copy-email__face'), /grid-area:\s*1\s*\/\s*1/)
})

test('every email copy control on the site is the shared component', () => {
    for (const file of ['src/components/Footer.jsx', 'src/pages/Contact.jsx', 'src/pages/Recruiter.jsx']) {
        const src = read(file)
        assert.match(src, /<CopyEmail\b/, `${file} uses CopyEmail`)
        assert.doesNotMatch(src, /function CopyButton|cta__copy|setCopied\(/, `${file} has no local copy control`)
    }
    const comp = read('src/components/ui/CopyEmail.jsx')
    assert.match(comp, /aria-live/, 'result is announced')
    assert.match(comp, /execCommand|select/, 'has a fallback when the clipboard API fails')
})
