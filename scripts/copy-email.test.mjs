// D-181, D-232: one EmailAction wherever the site offers its email, so no
// address or "Email me" link is left without a copy icon.
// Run: node --test scripts/copy-email.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { BUILDS } from '../src/data/aboutData.js'

const root = new URL('../', import.meta.url)
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8')
const files = fs.readdirSync(new URL('src', root), { recursive: true })
    .map((p) => `src/${String(p).split(path.sep).join('/')}`).filter((p) => /\.(jsx|tsx)$/.test(p))

test('every email link in the interface is EmailAction', () => {
    const own = 'src/components/controls/EmailAction.tsx'
    for (const file of files.filter((p) => p !== own)) {
        const src = read(file)
        assert.doesNotMatch(src, /href=(\{emailHref|\{`mailto:|"mailto:)/, `${file}: use EmailAction, not a bare mail link`)
        assert.doesNotMatch(src, /<CopyButton value=\{siteStatus\.email\}/, `${file}: use EmailAction, not a separate copy button`)
        assert.doesNotMatch(src, />\{siteStatus\.email\}</, `${file}: shows an address without a copy icon`)
    }
    for (const file of ['components/home/HomeHero.tsx', 'components/home/HomeContact.tsx', 'components/home/HomeServices.tsx', 'components/layout/Footer.tsx',
        'components/chat/ChatSurface.jsx', 'pages/About.tsx', 'pages/NotFound.tsx', 'pages/Privacy.tsx', 'pages/Terms.tsx', 'pages/Refund.tsx',
        'pages/Services.jsx', 'pages/ServiceDetail.jsx', 'pages/Projects.tsx', 'pages/ActivityTimeline.jsx']) {
        assert.match(read(`src/${file}`), /<EmailAction\b/, `${file} offers the email`)
    }
    const comp = read(own)
    assert.match(comp, /<CopyButton\b[^>]*name="Copy email address"/, 'copies through the shared button')
})

test('the pages without React have the same pair', () => {
    const missing = read('public/404.html')
    assert.match(missing, /mailto:gaurav\.ky\.work@gmail\.com"[^>]*>Email me<\/a><button type="button" class="copy"[^>]*aria-label="Copy email address"/)
    assert.match(read('src/components/post/OldPostBody.tsx'), /a\[href\^="mailto:"\]/, 'old posts get the icon too')
})

test('/contact still lands on the email section of About', () => {
    const { redirects } = JSON.parse(read('vercel.json'))
    const to = (source) => redirects.find((r) => r.source === source)?.destination
    assert.equal(to('/contact'), '/about#contact')
    assert.equal(to('/recruiter'), '/about')
    assert.match(read('src/pages/About.tsx'), /<Section id="contact"[\s\S]*<EmailAction\b/)
})

test('About names its projects as the project data does', () => {
    const data = read('src/data/projectsData.js')
    for (const { slug, title } of BUILDS) {
        const at = data.indexOf(`slug: "${slug}"`)
        assert.ok(at > 0, slug)
        assert.ok(data.slice(at, at + 9000).includes(`title: "${title}"`), title)
    }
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
