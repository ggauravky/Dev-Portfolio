// The shared layout parts and controls as plain HTML, before any script runs.
//   npm run test:parts

import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outfile = path.join(root, 'node_modules/.cache/parts-test.mjs') // here, so bare imports resolve
mkdirSync(path.dirname(outfile), { recursive: true })
await build({
    stdin: {
        contents: `
            import { createElement as h } from 'react'
            import { renderToStaticMarkup } from 'react-dom/server'
            import { MemoryRouter } from 'react-router-dom'
            export { h }
            export const html = (el) => renderToStaticMarkup(h(MemoryRouter, null, el))
            export { default as BackRow } from './src/components/layout/BackRow'
            export { default as Page } from './src/components/layout/Page'
            export { default as Reveal } from './src/components/layout/Reveal'
            export { default as SectionHeader } from './src/components/layout/SectionHeader'
            export { default as Button } from './src/components/controls/Button'
            export { default as CopyButton } from './src/components/controls/CopyButton'
            export { default as TextLink } from './src/components/controls/TextLink'`,
        resolveDir: root,
        loader: 'tsx',
    },
    outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external',
    jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'error',
})
const { h, html, BackRow, Page, Reveal, SectionHeader, Button, CopyButton, TextLink } = await import(pathToFileURL(outfile).href)

test('Reveal hides nothing in the HTML', () => {
    const out = html(h(Reveal, { order: 2, as: 'li' }, 'Row'))
    assert.match(out, /^<li style="--order:2">Row<\/li>$/)
    assert.match(html(h(Reveal, { order: 40 }, 'Late')), /--order:4"/, 'delay is capped')
})

test('Page and headers have the right landmarks', () => {
    assert.match(html(h(Page, null, 'x')), /^<main id="content"/)
    assert.match(html(h(SectionHeader, { id: 'work', label: 'work' })), /<h2 id="work">work<\/h2>/)
    assert.match(html(h(BackRow, { href: '/', label: 'home' })), /<nav aria-label="Back"[\s\S]*href="\/"/)
})

test('new-tab links are safe and say so', () => {
    for (const el of [
        h(TextLink, { href: 'https://example.com', external: true }, 'site'),
        h(Button, { href: '/resume.pdf', external: true }, 'resume'),
        h(SectionHeader, { id: 'a', label: 'a', link: { label: 'all', href: 'https://example.com', external: true } }),
    ]) {
        const out = html(el)
        assert.match(out, /target="_blank" rel="noopener noreferrer"/)
        assert.match(out, /opens in a new tab/)
    }
})

test('a disabled or loading control is announced and keeps focus', () => {
    const disabled = html(h(Button, { disabled: true }, 'Send'))
    assert.match(disabled, /aria-disabled="true"/)
    assert.doesNotMatch(disabled, / disabled/)
    const loading = html(h(Button, { loading: true, icon: () => null }, 'Send'))
    assert.match(loading, /aria-busy="true"/)
    assert.doesNotMatch(html(h(Button, { href: '/projects', disabled: true }, 'Work')), /href/)
    assert.match(html(h(Button, null, 'Send')), /^<button type="button"/)
})

test('CopyButton has a name and a polite status', () => {
    const out = html(h(CopyButton, { value: 'a@b.c', label: 'a@b.c' }))
    assert.match(out, /aria-label="Copy a@b\.c"/)
    assert.match(out, /role="status"/)
})

// The phone menu and the old footer are gone, so these two lists are the way round the site.
test('every main page is in the navbar or footer, and every link there is a route', () => {
    const read = (file) => readFileSync(path.join(root, file), 'utf8')
    const links = new Set([...`${read('src/components/layout/Navbar.tsx')}${read('src/components/layout/Footer.tsx')}`
        .matchAll(/['"](\/#?[a-z-]*)['"]/g)].map((match) => match[1]))
    const routes = new Set([...read('src/App.jsx').matchAll(/path="(\/[a-z-]*)"/g)].map((match) => match[1]))
    for (const page of ['/', '/projects', '/services', '/journey', '/blog', '/about', '/#skills', '/updates',
        '/support', '/my-activity', '/privacy', '/terms', '/refund']) assert.ok(links.has(page), page)
    for (const link of links) assert.ok(routes.has(link.replace(/#.*/, '')), link)
})

test('the assistant pill names the page, and stays off sign-in, booking and payment', async () => {
    const { pillHidden, pillLabel } = await import('../src/components/chat/pillLabel.ts')
    assert.equal(pillLabel('/'), 'Ask about my work')
    assert.equal(pillLabel('/projects'), 'Ask about my work')
    assert.equal(pillLabel('/projects/instax'), 'Ask about this project')
    assert.equal(pillLabel('/blog/what-is-mcp'), 'Ask about this post')
    assert.equal(pillLabel('/services/fullstack-development'), 'Ask about this service')
    for (const page of ['/login', '/booknow', '/payment-success/abc', '/support']) assert.ok(pillHidden(page), page)
    for (const page of ['/', '/projects', '/services/fullstack-development']) assert.ok(!pillHidden(page), page)
})
