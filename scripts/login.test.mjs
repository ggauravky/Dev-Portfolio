// /login states and the /backend proxy (D-194).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { proxyToBackend } from '../api/backend.js'
import { isGoogleAuthorizationUrl, viewFromSearch } from '../src/lib/loginFlow.js'

test('the status in the URL picks the first view, and nothing else does', () => {
    assert.equal(viewFromSearch(''), 'idle')
    assert.equal(viewFromSearch('?status=success'), 'verifying')
    assert.equal(viewFromSearch('?status=cancelled'), 'cancelled')
    assert.equal(viewFromSearch('?status=error'), 'error')
    for (const forged of ['?status=done', '?status=constructor', '?status=%3Cscript%3E']) assert.equal(viewFromSearch(forged), 'idle')
})

test('the button only opens Google', () => {
    assert.equal(isGoogleAuthorizationUrl('https://accounts.google.com/o/oauth2/v2/auth?client_id=x'), true)
    for (const url of ['https://accounts.google.com.evil.test/o/oauth2/v2/auth', 'https://evil.test/o/oauth2/', 'javascript:alert(1)', 'http://accounts.google.com/o/oauth2/v2/auth', '/login', undefined]) {
        assert.equal(isGoogleAuthorizationUrl(url), false)
    }
})

const env = { VITE_API_URL: 'https://api.example.test/', SITE_PROXY_SECRET: 'proxy-secret' }
const send = async (path, options = {}, reply = () => Response.json({ success: true })) => {
    let sent
    const response = await proxyToBackend(new Request(`https://site.example.test${path}`, options), {
        env,
        fetchImpl: async (url, init) => { sent = { url, ...init }; return reply() },
    })
    return { response, sent }
}

test('the proxy forwards a request with only the listed headers and cookies', async () => {
    const { sent } = await send('/backend/api/activity/my?page=2&path=api%2Factivity%2Fmy', {
        headers: {
            cookie: 'chat_id=1; portfolio_session=abc; __Host-portfolio_oauth=def; _ga=2',
            'x-real-ip': '203.0.113.9', 'x-site-client-ip': '6.6.6.6', 'x-forwarded-for': '6.6.6.6', 'x-admin-key': 'k', origin: 'https://site.example.test',
        },
    })
    assert.equal(sent.url, 'https://api.example.test/api/activity/my?page=2')
    assert.equal(sent.redirect, 'manual')
    assert.deepEqual(Object.fromEntries(sent.headers), {
        cookie: 'portfolio_session=abc; __Host-portfolio_oauth=def',
        origin: 'https://site.example.test',
        'x-site-client-ip': '203.0.113.9',
        'x-site-proxy-secret': 'proxy-secret',
    })
})

test('the proxy also reads the path from the rewrite, and passes bodies through', async () => {
    const { sent } = await send('/api/backend?path=api/auth/google/callback&code=a%2Fb&state=s')
    assert.equal(sent.url, 'https://api.example.test/api/auth/google/callback?code=a%2Fb&state=s')
    const post = await send('/backend/api/auth/logout', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } })
    assert.equal(new TextDecoder().decode(post.sent.body), '{}')
})

test('passkey routes and their cookie pass the proxy (D-256)', async () => {
    const id = 'a'.repeat(24)
    for (const [method, path] of [['POST', 'login/options'], ['POST', 'register/verify'], ['PATCH', id], ['DELETE', id]]) {
        const { response, sent } = await send(`/backend/api/auth/passkeys/${path}`, {
            method, body: '{}', headers: { 'content-type': 'application/json', cookie: 'other=1; __Host-portfolio_passkey=abc; portfolio_session=s' },
        }, () => new Response('{}', { headers: { 'set-cookie': '__Host-portfolio_passkey=new; Path=/; Secure; HttpOnly' } }))
        assert.equal(sent.url, `https://api.example.test/api/auth/passkeys/${path}`)
        assert.equal(new Headers(sent.headers).get('cookie'), '__Host-portfolio_passkey=abc; portfolio_session=s')
        assert.match(response.headers.getSetCookie()[0], /^__Host-portfolio_passkey=new; Path=\/; Secure; HttpOnly$/)
    }
})

test('the proxy refuses paths and methods outside the API', async () => {
    for (const path of ['/backend/health', '/backend/api/contact/stats', '/backend/api/payment/webhook/razorpay', '/backend/api/auth/..%2f..%2fadmin', '/backend/api/auth//evil.test', '/api/backend?path=https://evil.test', '/api/backend']) {
        const { response, sent } = await send(path)
        assert.equal(response.status, 404, path)
        assert.equal(sent, undefined)
    }
    assert.equal((await send('/backend/api/auth/me', { method: 'PUT', body: 'x' })).response.status, 405)
})

test('redirects and every cookie come back; other headers do not', async () => {
    const { response } = await send('/backend/api/auth/google/callback?code=x', {}, () => {
        const headers = new Headers({ location: 'https://site.example.test/login?status=success', 'x-powered-by': 'x', 'access-control-allow-origin': '*' })
        headers.append('set-cookie', 'a=1; HttpOnly')
        headers.append('set-cookie', 'b=2; HttpOnly')
        return new Response(null, { status: 303, headers })
    })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), 'https://site.example.test/login?status=success')
    assert.deepEqual(response.headers.getSetCookie(), ['a=1; HttpOnly', 'b=2; HttpOnly'])
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-powered-by'), null)
    assert.equal(response.headers.get('access-control-allow-origin'), null)
})

test('an unreachable API is a 502, or the login page after Google', async () => {
    const down = () => { throw new Error('connect ECONNREFUSED 10.0.0.1') }
    const { response } = await send('/backend/api/auth/me', {}, down)
    assert.equal(response.status, 502)
    assert.ok(!(await response.text()).includes('10.0.0.1'))
    const callback = await send('/backend/api/auth/google/callback?code=x', {}, down)
    assert.equal(callback.response.headers.get('location'), '/login?status=error')
})

test('vercel.json serves /login and /backend', () => {
    const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
    assert.ok(rewrites.some((r) => r.source === '/login' && r.destination === '/login/index.html'))
    assert.deepEqual(rewrites[0], { source: '/backend/(.*)', destination: '/api/backend?path=$1' })
})
