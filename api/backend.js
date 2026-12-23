// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// /backend/* → the Express API on Render (D-194). Going through the site's own
// domain makes the session cookie first-party, so it can be SameSite=Lax and
// works in browsers that block third-party cookies.
//
// Only the listed API areas, methods, headers and cookies pass. The visitor's
// address goes along with a secret the API checks (SITE_PROXY_SECRET), so its
// rate limits still see one visitor, not Vercel.

import { refuseBots } from '../lib/botid/verify.js'

const DEFAULT_BACKEND = 'https://dev-portfolio-ojfs.onrender.com'
const PREFIX = '/backend/'
const ALLOWED_PATH = /^api\/(?:auth|activity|blog|payment)(?:\/[A-Za-z0-9_-]+)+$/
// Public forms: POST only, and only after the bot check (D-200). The API refuses
// them from anywhere else (backend/middleware/requireSite.js).
const FORM_PATHS = new Set(['api/contact', 'api/newsletter/subscribe'])
const BLOCKED_PATH = /^api\/payment\/webhook(?:\/|$)/ // Razorpay calls Render directly
const OAUTH_CALLBACK = 'api/auth/google/callback'
const METHODS = new Set(['GET', 'POST', 'PATCH', 'DELETE'])
const REQUEST_HEADERS = ['accept', 'content-type', 'origin', 'user-agent', 'x-session-id']
const RESPONSE_HEADERS = ['cache-control', 'content-disposition', 'content-type', 'location', 'pragma', 'retry-after', 'x-request-id']
const OUR_COOKIE = /^(?:__Host-)?portfolio_[a-z]+=/
const TIMEOUT_MS = 55000 // a sleeping Render instance can take most of a minute

const json = (status, message, code) =>
    Response.json({ success: false, message, ...(code ? { code } : {}) }, { status, headers: { 'Cache-Control': 'no-store' } })

export async function proxyToBackend(request, { env = process.env, fetchImpl = fetch, verify = refuseBots } = {}) {
    const url = new URL(request.url, 'https://site.invalid')
    const path = url.pathname.startsWith(PREFIX)
        ? url.pathname.slice(PREFIX.length)
        : url.searchParams.get('path') || ''
    // Added by the rewrite in vercel.json, not part of the API's query.
    url.searchParams.delete('path')

    const form = FORM_PATHS.has(path)
    if ((!form && !ALLOWED_PATH.test(path)) || BLOCKED_PATH.test(path)) return json(404, 'Route not found')
    if (form ? request.method !== 'POST' : !METHODS.has(request.method)) return json(405, 'Method not allowed')

    if (form) {
        // Each of these sends an email and has no site-wide cap, so no verdict
        // means no message; the form keeps its text and shows the address.
        const refusal = await verify({ headers: request.headers, route: path, failOpen: false, env })
        if (refusal) return json(refusal.status, refusal.message, refusal.code)
    }

    const headers = new Headers()
    for (const name of REQUEST_HEADERS) {
        const value = request.headers.get(name)
        if (value) headers.set(name, value)
    }
    const cookies = (request.headers.get('cookie') || '').split(/;\s*/).filter((pair) => OUR_COOKIE.test(pair))
    if (cookies.length) headers.set('cookie', cookies.join('; '))

    // Vercel sets x-real-ip itself, so a visitor can't choose it.
    const clientIp = request.headers.get('x-real-ip')
    if (env.SITE_PROXY_SECRET && clientIp) {
        headers.set('x-site-proxy-secret', env.SITE_PROXY_SECRET.trim())
        headers.set('x-site-client-ip', clientIp)
    }

    const backend = (env.VITE_API_URL || DEFAULT_BACKEND).replace(/\/+$/, '')
    const hasBody = request.method !== 'GET'

    let upstream
    try {
        upstream = await fetchImpl(`${backend}/${path}${url.searchParams.size ? `?${url.searchParams}` : ''}`, {
            method: request.method,
            headers,
            body: hasBody ? await request.arrayBuffer() : undefined,
            redirect: 'manual',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
    } catch (error) {
        // Google's redirect lands here as a page load: show the page, not JSON.
        if (path === OAUTH_CALLBACK) {
            return new Response(null, { status: 303, headers: { Location: '/login?status=error', 'Cache-Control': 'no-store' } })
        }
        // 504: the API may still have done the work, so callers must not say it didn't.
        return json(error?.name === 'TimeoutError' ? 504 : 502, 'The server is not responding. Please try again in a minute')
    }

    const responseHeaders = new Headers({ 'Cache-Control': 'no-store' })
    for (const name of RESPONSE_HEADERS) {
        const value = upstream.headers.get(name)
        if (value) responseHeaders.set(name, value)
    }
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append('set-cookie', cookie)
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
}

const handler = (request) => proxyToBackend(request)

export const GET = handler
export const POST = handler
export const PATCH = handler
export const DELETE = handler
