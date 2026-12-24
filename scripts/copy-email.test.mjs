// D-181: one CopyEmail everywhere, and the CSS contract that keeps the
// address and its button on one optical centre line. A browser check measured
// the result (glyph-centre offset <= 0.5px at every placement); this guards
// the rules that produce it. Run: node --test scripts/copy-email.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const css = read('src/components/controls/copyEmail.css')
const block = (sel) => {
    const i = css.indexOf(`${sel} {`)
    assert.ok(i >= 0, `${sel} rule exists`)
    return css.slice(i, css.indexOf('}', i))
}

test('the button sits on the address line without stretching it', () => {
    const row = block('.copy-email')
    assert.match(row, /display:\s*inline-flex/)
    assert.match(row, /align-items:\s*baseline/)
    const btn = block('.copy-email .copy-email__btn')
    assert.match(btn, /align-self:\s*center/)
    assert.match(btn, /flex:\s*none/)
    assert.match(btn, /height:\s*var\(--copy-s\)/)
    assert.match(btn, /margin-block:\s*-4px/)
    assert.match(block('.copy-email__btn::after'), /inset:\s*-11px -16px -11px -6px/, 'the target reaches 44px')
})

test('the faces stack in one cell, so Copy/Copied never changes the width', () => {
    assert.match(block('.copy-email__face'), /grid-area:\s*1\s*\/\s*1/)
})

test('every displayed contact email is the shared component', () => {
    const files = [
        'src/components/chat/ChatSurface.jsx',
        'src/pages/Privacy.tsx', 'src/pages/Terms.tsx', 'src/pages/Refund.tsx',
    ]
    for (const file of files) {
        const src = read(file)
        assert.match(src, /<CopyEmail\b/, `${file} uses CopyEmail`)
        assert.doesNotMatch(src, /function CopyButton\(\{ email|cta__copy/, `${file} has no local email copy control`)
        assert.doesNotMatch(src, />\{(?:EMAIL|siteStatus\.email)\}</, `${file} shows no address without a copy control`)
    }
    const footer = read('src/components/layout/Footer.tsx')
    assert.match(footer, /mailto:\$\{siteStatus\.email\}/, 'the footer opens the mail app')
    assert.match(footer, /<CopyButton value=\{siteStatus\.email\}/, 'and copies the address')
    for (const file of ['src/components/home/HomeContact.tsx', 'src/pages/About.tsx']) {
        const src = read(file)
        assert.match(src, /href=\{emailHref\(\)\}/, `${file} opens the mail app`)
        assert.match(src, /<CopyButton value=\{siteStatus\.email\}/, `${file} copies the address`)
    }
    const comp = read('src/components/controls/CopyEmail.tsx')
    assert.match(comp, /mailto:/, 'the address stays a mailto link')
    assert.match(comp, /aria-live/, 'result is announced')
    assert.match(comp, /copyText/, 'copies through the shared helper')
})

test('the inline button keeps its place and is hidden only where hover is sure', () => {
    // D-188: hidden by opacity alone (no display or size change), never on a
    // device with a touch screen, and shown on keyboard focus.
    const i = css.indexOf('.copy-email[data-reveal][data-state=')
    assert.ok(i > 0)
    const media = css.slice(css.lastIndexOf('@media', i), i)
    assert.match(media, /hover: hover/)
    assert.match(media, /not \(any-pointer: coarse\)/)
    const rule = css.slice(i, css.indexOf('}', i))
    assert.match(rule, /:focus-visible/)
    assert.match(rule, /opacity:\s*0/)
    assert.doesNotMatch(rule, /display|width|position|visibility/)
})

/** Runs copyText against a fake browser. */
async function runCopy({ clipboard, exec }) {
    const { copyText } = await import('../src/lib/clipboard.js')
    const log = { focused: 0, removed: 0 }
    const saved = ['navigator', 'document'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
    const body = { append() {} }
    const fake = {
        navigator: { clipboard },
        document: {
            body,
            activeElement: { closest: () => null, focus: () => { log.focused += 1 } },
            createElement: () => ({ style: {}, setAttribute() {}, select() {}, remove: () => { log.removed += 1 } }),
            execCommand: exec,
        },
    }
    for (const k of Object.keys(fake)) Object.defineProperty(globalThis, k, { value: fake[k], configurable: true, writable: true })
    try { return { ok: await copyText('a@b.co'), ...log } } finally {
        for (const [k, d] of saved) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k] }
    }
}

test('copyText: Clipboard API, then execCommand, and false only when both fail', async () => {
    const refuse = { writeText: async () => { throw new Error('denied') } }
    assert.equal((await runCopy({ clipboard: { writeText: async () => {} }, exec: () => assert.fail('not needed') })).ok, true)
    assert.deepEqual(await runCopy({ clipboard: refuse, exec: () => true }), { ok: true, focused: 1, removed: 1 })
    assert.equal((await runCopy({ clipboard: undefined, exec: () => true })).ok, true)
    assert.equal((await runCopy({ clipboard: refuse, exec: () => false })).ok, false)
    assert.deepEqual(await runCopy({ clipboard: undefined, exec: () => { throw new Error('gone') } }), { ok: false, focused: 1, removed: 1 })
})
