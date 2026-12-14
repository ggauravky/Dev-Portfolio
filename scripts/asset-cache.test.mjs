import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import missingAsset from '../api/asset-not-found.js'

test('missing asset responses use a real 404 and opt out of browser and edge caching', () => {
    const headers = new Map()
    let status
    let body
    missingAsset({}, {
        setHeader: (name, value) => headers.set(name.toLowerCase(), value),
        status: (code) => {
            status = code
            return { send: (value) => { body = value } }
        },
    })
    assert.equal(status, 404)
    assert.equal(body, 'Asset not found')
    for (const name of ['cache-control', 'cdn-cache-control', 'vercel-cdn-cache-control']) {
        assert.equal(headers.get(name), 'no-store')
    }
})

test('Vercel keeps immutable caching for existing assets and uses a rewrite for misses', () => {
    const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
    const fallback = config.rewrites.find((rule) => rule.destination === '/api/asset-not-found')
    const source = new RegExp(`^${fallback.source.replace(':file', '')}$`)
    for (const path of ['/assets/chunk-abcdefgh.js', '/assets/style-abcdefgh.css', '/missing.mjs']) assert.match(path, source)
    for (const path of ['/api/asset-not-found', '/api/missing.js', '/recruiter', '/assets/image.webp']) assert.doesNotMatch(path, source)
    assert.equal(config.rewrites.at(-1), fallback)
    const assets = config.headers.find((rule) => rule.source === '/assets/:path*')
    assert.equal(assets.headers.find(({ key }) => key === 'Cache-Control').value, 'public, max-age=31536000, immutable')
})
