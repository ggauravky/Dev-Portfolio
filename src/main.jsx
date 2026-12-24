// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import './index.css'
// All CSS ships as one render-blocking file (cssCodeSplit: false, D-046), so the
// Home hero shell in index.html is styled before the app boots (D-044).

import { setMountGate, shellReady } from './lib/shellGate'

// Boot (D-044, reworked in D-181). The static shell ("/" hero, or a route
// shell, D-057) paints before any JS. The app then downloads straight after
// that first paint, in parallel with the shell's arrival, and mounts as soon
// as replacing the shell can't be seen: its finite intro animations are done
// and its fonts are in (src/lib/shellGate.js; infinite decoration such as the
// availability dot is never waited on; capped at 1.2 s). Downloading never
// waits on animation or fonts.
let booted = false
const boot = () => {
    if (booted) return
    booted = true
    import('./boot.jsx').catch(() => {
        // A stale-deploy chunk 404 or a network blip would leave the page dead:
        // reload once per session to pick up the current build.
        try {
            if (sessionStorage.getItem('gky-boot-retry')) return
            sessionStorage.setItem('gky-boot-retry', '1')
        } catch {
            return
        }
        window.location.reload()
    })
}

// The three faces a shell uses. `document.fonts.ready` isn't enough: it
// resolves at once if a face hasn't started loading yet.
const SHELL_FONTS = ['400 48px Newsreader', '400 15px Inter', '400 12px "JetBrains Mono"']

const afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0))

const shellEl = () => document.getElementById('home-shell') || document.getElementById('route-shell')

// A route with a shell also fetches its own chunk alongside boot, not after it
// (D-056); App's route loader reuses the same module (src/lib/routeChunks.js).
const ROUTE_CHUNKS = [
    [/^\/projects\/?$/, () => import('./pages/Projects')],
    [/^\/projects\/[^/]+\/?$/, () => import('./pages/ProjectDetail')],
    [/^\/about\/?$/, () => import('./pages/About')],
    [/^\/skills\/?$/, () => import('./pages/Skills')],
    [/^\/journey\/?$/, () => import('./pages/Journey')],
    [/^\/services\/?$/, () => import('./pages/Services')],
    [/^\/blog\/?$/, () => import('./pages/Blog')],
    [/^\/updates\/?$/, () => import('./pages/Updates')],
    [/^\/privacy\/?$/, () => import('./pages/Privacy')],
    [/^\/terms\/?$/, () => import('./pages/Terms')],
    [/^\/refund\/?$/, () => import('./pages/Refund')],
    [/^\/blog\/[^/]+\/?$/, () => import('./pages/BlogPost')],
    [/^\/(services\/[^/]+|frontend-development|backend-development|full-stack-development|ai-data-science-guidance)\/?$/, () => import('./pages/ServiceDetail')],
]

const start = () => {
    const route = ROUTE_CHUNKS.find(([re]) => re.test(location.pathname))
    if (route) route[1]().catch(() => {})
    boot()
}

const shell = shellEl()
const gate = () => shellReady({
    shell,
    fonts: document.fonts ? SHELL_FONTS : [],
    loadFont: (font) => document.fonts.load(font),
    hidden: () => document.visibilityState === 'hidden',
    reducedMotion: () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
})
if (!shell || document.visibilityState === 'hidden') {
    // No shell to protect, or a hidden tab (no frames, no rAF): go at once.
    start()
} else {
    // CSS animations exist only once styles are resolved, so the gate is read
    // after the first paint; the download starts in the same tick.
    afterPaint(() => {
        // performance marks make the handoff measurable (DevTools, tests).
        setMountGate(gate().then((reason) => { performance.mark('boot:gate', { detail: reason }); return reason }))
        start()
    })
}

// unlock("…") for the curious (D-164): a lazy chunk, registered once the page
// is idle, so it never touches the boot path. Silent until called.
const idle = (fn) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 2000))
idle(() => {
    import('./lib/easterEggs/console.js').then((m) => m.registerUnlock()).catch(() => {})
})

// ── Service Worker registration ─────────────────────────────────────────────
function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return

    // No success log in production (D-173): only a real failure is reported.
    navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((error) => {
            console.error('[PWA] Service worker registration failed:', error)
        })
}

async function clearDevelopmentServiceWorker() {
    if (!('serviceWorker' in navigator)) return

    try {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map((registration) => registration.unregister()))

        if ('caches' in window) {
            const cacheNames = await caches.keys()
            await Promise.all(
                cacheNames
                    .filter((name) => name.startsWith('portfolio-offline-'))
                    .map((name) => caches.delete(name)),
            )
        }
    } catch (error) {
        console.warn('[PWA] Development service worker cleanup failed:', error)
    }
}

if (typeof document !== 'undefined') {
    const initializeServiceWorker = import.meta.env.PROD
        ? registerServiceWorker
        : clearDevelopmentServiceWorker

    if (document.readyState === 'complete') {
        void initializeServiceWorker()
    } else {
        window.addEventListener('load', () => void initializeServiceWorker(), { once: true })
    }
}
