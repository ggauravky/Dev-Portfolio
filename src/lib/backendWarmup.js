// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One backend warm-up per visit (V4, D-173). The Render instance sleeps after
// about 15 idle minutes and takes 6–11 s to start; the old warm-up ran only
// on the routes that call it (D-123), so a visitor who read a project and then
// opened Contact still met a cold start. Now the first visit to any page wakes
// it once, at idle time, off the first-paint path:
//   - one request per tab session, deduplicated (one promise, a session flag)
//   - GET /health only: no MongoDB, no auth, no third party (backend/server.js)
//   - never cached: `cache: 'no-store'` here, `Cache-Control: no-store` on the
//     server, and the service worker ignores cross-origin requests (public/sw.js)
//   - no credentials, no cookies, no /api/auth/me
//   - bounded: a 35 s timeout (cold starts measured at 27 s) and at most one
//     retry 3 s after a fast failure; no polling
//   - silent: nothing is shown and nothing is logged on failure (offline,
//     blocked, cold); a page that needs the backend still makes its own call
//   - skipped when offline or when the visitor asked to save data
// Timing is recorded as a performance measure ("backend-warmup"), not logged.

const SESSION_KEY = 'backend-warm-at'
const FRESH_MS = 10 * 60 * 1000 // a warm-up in the last 10 minutes of this tab session is enough
// Measured 2026-12-11: a cold Render start answered /health after 27.0 s, a
// warm one in 0.49 s. One request held open in the background is harmless and
// lets the readiness be measured; Render starts the instance on its arrival.
const TIMEOUT_MS = 35 * 1000
// Only a fast failure (a network error, a 502 while the proxy restarts) is
// retried, once; a slow one already did its job of waking the instance.
const FAST_FAIL_MS = 5 * 1000
const RETRY_DELAY_MS = 3000

let pending = null
let readyAt = 0
let failedAt = 0

const ENV = import.meta.env || {} // undefined outside Vite (node tests)
const apiOrigin = (env = ENV) => String(env.VITE_API_URL || (env.DEV ? 'http://localhost:5000' : '')).replace(/\/+$/, '')

// A success or a failure in the last 10 minutes of this tab session: a full
// reload (or a second tab page) doesn't ask again.
function recentlyTried(now) {
    try {
        const at = Number(sessionStorage.getItem(SESSION_KEY) || 0)
        return at > 0 && now - at < FRESH_MS
    } catch {
        return false
    }
}

function remember(now) {
    try { sessionStorage.setItem(SESSION_KEY, String(now)) } catch { /* private mode: dedupe by promise only */ }
}

async function attempt(url, fetchImpl) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
        const res = await fetchImpl(url, { method: 'GET', mode: 'cors', credentials: 'omit', cache: 'no-store', signal: controller.signal })
        return res.ok
    } catch {
        return false
    } finally {
        clearTimeout(timer)
    }
}

/**
 * Wake the backend once. Resolves true when /health answered, false otherwise;
 * never rejects. Safe to call from anywhere, any number of times.
 */
export function warmBackend({ fetchImpl = typeof fetch === 'function' ? fetch.bind(globalThis) : null, now = Date.now, env = ENV } = {}) {
    const settledAt = failedAt || readyAt
    if (pending && !(settledAt && now() - settledAt >= FRESH_MS)) return pending
    failedAt = 0
    readyAt = 0
    const origin = apiOrigin(env)
    const nav = typeof navigator !== 'undefined' ? navigator : {}
    // Not kept: once the connection is back, the next call may really ask.
    if (nav.onLine === false) return Promise.resolve(false)
    if (!origin || !fetchImpl || nav.connection?.saveData || recentlyTried(now())) {
        failedAt = now()
        pending = Promise.resolve(false)
        return pending
    }
    const url = `${origin}/health`
    const mark = (name) => { try { performance.mark(name) } catch { /* old browsers */ } }
    mark('backend-warmup-start')
    pending = (async () => {
        const first = now()
        let ok = await attempt(url, fetchImpl)
        if (!ok && nav.onLine !== false && now() - first < FAST_FAIL_MS) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
            ok = await attempt(url, fetchImpl)
        }
        remember(now())
        if (ok) {
            readyAt = now()
            mark('backend-warmup-end')
            try { performance.measure('backend-warmup', 'backend-warmup-start', 'backend-warmup-end') } catch { /* no marks */ }
        }
        return ok
    })()
    // 10+ minutes on, a later call (a long-open tab reaching for a form) may ask
    // again, because the server has gone back to sleep; no timer.
    pending.then((ok) => { if (!ok) failedAt = now() })
    return pending
}

/** When the warm-up finished (ms epoch), or 0. For measurements only. */
export const backendReadyAt = () => readyAt

/** Tests only: forget this page load's warm-up. */
export function resetBackendWarmupForTests() {
    pending = null
    readyAt = 0
    failedAt = 0
}

/** Schedule the warm-up after the page has loaded and gone idle. */
export function scheduleBackendWarmup() {
    if (typeof window === 'undefined') return () => {}
    let cancelled = false
    let idleId = null
    let timer = null
    const run = () => {
        if (cancelled) return
        if (navigator.onLine === false) window.addEventListener('online', run, { once: true })
        else void warmBackend()
    }
    const whenIdle = () => {
        if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(run, { timeout: 3000 })
        else timer = window.setTimeout(run, 1500)
    }
    if (document.readyState === 'complete') whenIdle()
    else window.addEventListener('load', whenIdle, { once: true })
    return () => {
        cancelled = true
        window.removeEventListener('load', whenIdle)
        window.removeEventListener('online', run)
        if (idleId !== null && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId)
        if (timer !== null) window.clearTimeout(timer)
    }
}
