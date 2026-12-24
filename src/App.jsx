// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { Navigate, Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import PropTypes from 'prop-types'

import { Toaster, ToastBar } from 'react-hot-toast'
import Footer from './components/layout/Footer'
import ErrorBoundary from './components/ErrorBoundary'
import Navbar from './components/layout/Navbar'
import Router from './components/chrome/ViewTransitionRouter'
import { revealInstantFor } from './lib/revealGate'
import { followSystemTheme } from './lib/theme'
import NetworkStatusBanner from './components/NetworkStatusBanner'
import { scheduleBackendWarmup } from './lib/backendWarmup'
import { initializeAnalytics, trackPageView } from './utils/analytics'
import { CHAT_ENABLED, OPEN_CHAT_EVENT, loadChatSurface } from './components/chat/chatEvents'
import {
    About, Blog, BlogPost, Journey, Privacy, Projects, ProjectDetail, Refund, ServiceDetail, Services, Terms, Updates,
} from './lib/routeChunks'

import Home from './pages/Home'

const loadSearchDialog = () => import('./components/search/SearchDialog')
const SearchDialog = lazy(loadSearchDialog)
// The chat surface is its own lazy chunk, fetched on intent (P-chat-2, D-104).
const ChatSurface = lazy(loadChatSurface)
const AskPill = lazy(() => import('./components/chat/AskPill'))

// The Projects page is the likeliest next click: fetched once this page is done
// loading, so it never competes with it (D-224).
const preloadProjects = () => {
    const load = () => { Projects.preload().catch(() => {}) }
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 5000 })
    else window.setTimeout(load, 2000)
}
if (document.readyState === 'complete') preloadProjects()
else window.addEventListener('load', preloadProjects, { once: true })
const Login = lazy(() => import('./pages/Login'))
const ActivityTimeline = lazy(() => import('./pages/ActivityTimeline'))
const BookNow = lazy(() => import('./pages/BookNow'))
const Support = lazy(() => import('./pages/Support'))
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'))
const NotFound = lazy(() => import('./pages/NotFound'))
// Dev-only UI kit sheet; the DEV check removes it (and its chunk) from production builds.
const Kit = import.meta.env.DEV ? lazy(() => import('./pages/_Kit')) : null

// Per-route loading fallback (P6): a quiet skeleton of the page head (rail,
// h1, lede) in hairline blocks, announced to screen readers. It fades in only
// after 150 ms (layout.css), so fast route loads never flash it.
const PageLoader = () => (
    <div className="page-loading ds-page" role="status">
        <span className="sr-only">Loading page…</span>
        <div className="ds-inset" aria-hidden="true"><span /><span /><span /></div>
    </div>
)

// Each route gets its own Suspense so a lazy chunk never blanks the whole shell.
function R({ children }) {
    return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

R.propTypes = {
    children: PropTypes.node.isRequired,
}

// Scroll restoration (P6): back/forward (POP) returns to the position saved for
// that history entry; push/replace goes to the top, or to the #hash target.
// Positions are keyed by location.key in sessionStorage, so a reload keeps them.
const SCROLL_KEY = 'scroll-positions'
const readPositions = () => {
    try { return JSON.parse(sessionStorage.getItem(SCROLL_KEY)) || {} } catch { return {} }
}

/**
 * Goes straight to a hash target on arriving at a page, and stays on it while
 * the parts above it are still taking their final height (fonts, lazy parts).
 * Any input from the visitor, or 2 s, ends it.
 */
const INPUTS = ['wheel', 'touchstart', 'pointerdown', 'keydown']
function holdInPlace(target) {
    const go = () => target.scrollIntoView({ behavior: 'instant' })
    go()
    if (!('ResizeObserver' in window)) return () => {}
    const observer = new ResizeObserver(go)
    observer.observe(document.body)
    // The rise of a section ends without changing any height.
    const again = [100, 600].map((ms) => setTimeout(go, ms))
    const stop = () => {
        clearTimeout(timer)
        observer.disconnect()
        again.forEach(clearTimeout)
        INPUTS.forEach((type) => window.removeEventListener(type, stop))
    }
    const timer = setTimeout(stop, 2000)
    INPUTS.forEach((type) => window.addEventListener(type, stop, { passive: true }))
    return stop
}

function ScrollManager() {
    const location = useLocation()
    const navType = useNavigationType()
    const { key, hash, pathname } = location
    // Every full page load has the key "default", so it also needs its path:
    // otherwise one page opens at the position saved on another.
    const positionKey = key === 'default' ? `default:${pathname}` : key
    // The page on screen, to tell a jump within it from arriving on it.
    const shownPath = useRef(null)

    useEffect(() => {
        if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    }, [])

    // Remember this entry's position as the user scrolls. Saved once scrolling
    // pauses (150 ms), on leaving the page and on route change, not every
    // frame: sessionStorage is synchronous, and parsing and rewriting it on
    // each scroll frame was measurable main-thread work on phones (D-161).
    useEffect(() => {
        let timer = 0
        const save = () => {
            timer = 0
            const positions = readPositions()
            positions[positionKey] = window.scrollY
            try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify(positions)) } catch { /* private mode */ }
        }
        const onScroll = () => {
            window.clearTimeout(timer)
            timer = window.setTimeout(save, 150)
        }
        const onHide = () => { if (timer) { window.clearTimeout(timer); save() } }
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('pagehide', onHide)
        return () => {
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('pagehide', onHide)
            // A pending save belongs to this entry: write it before the key changes.
            onHide()
        }
    }, [positionKey])

    useEffect(() => {
        const arriving = shownPath.current !== pathname
        shownPath.current = pathname
        // An in-page `#hash` link makes a history entry the router didn't create,
        // so it has the same key ("default") as the page's first entry. Restoring
        // that key would cut the anchor's scroll short; let the hash scroll win.
        const inPageAnchor = hash && key === 'default'
        if (navType === 'POP' && !inPageAnchor) {
            const target = readPositions()[positionKey]
            if (typeof target === 'number') {
                // The restored screen appears whole, without replaying reveals.
                revealInstantFor(1200)
                // Lazy routes grow after first paint: retry until the page is
                // tall enough to reach the saved position (max ~1 s).
                let tries = 0
                let frame = 0
                const restore = () => {
                    const reachable = document.documentElement.scrollHeight - window.innerHeight >= target
                    if (reachable || tries++ > 60) {
                        window.scrollTo({ top: target, left: 0, behavior: 'instant' })
                        return
                    }
                    frame = requestAnimationFrame(restore)
                }
                restore()
                return () => cancelAnimationFrame(frame)
            }
        }
        if (hash) {
            // A lazy page may not have its target yet: look for it for up to 3 s.
            const id = decodeURIComponent(hash.slice(1))
            let tries = 0
            let timer = 0
            let unpin = () => {}
            const find = () => {
                const target = document.getElementById(id)
                if (!target) {
                    if (tries++ < 60) timer = setTimeout(find, 50)
                    return
                }
                if (arriving) {
                    revealInstantFor(1200)
                    unpin = holdInPlace(target)
                    return
                }
                target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
            }
            timer = setTimeout(find, 0)
            return () => { clearTimeout(timer); unpin() }
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        return undefined
    }, [key, positionKey, hash, navType, pathname])

    return null
}

// D-173 (replaces D-123's route-only ping): one silent, deduplicated wake-up of
// the Render backend per visit, on any page, after load at idle time, so a
// cold instance (6–11 s) is starting before the visitor reaches a page that
// needs it, and never sits on the first-paint path (src/lib/backendWarmup.js).
function BackendWarmup() {
    useEffect(() => scheduleBackendWarmup(), [])
    return null
}

function AnalyticsRouteTracker() {
    const { pathname, search } = useLocation()
    const lastRouteRef = useRef('')

    useEffect(() => {
        const routeKey = `${pathname}${search}`
        if (lastRouteRef.current === routeKey) {
            return
        }

        lastRouteRef.current = routeKey
        void trackPageView({ pathname, search })
    }, [pathname, search])

    return null
}

// One persistent shell on every route: the fixed navbar and the footer, both in
// the current design (D-205). --chrome-h keeps the navbar's room at the top.
// A page that throws is caught inside the shell, so the navigation and the
// sign-in control stay usable; the boundary resets when the path changes.
function AppLayout({ children }) {
    const { pathname } = useLocation()
    const login = /^\/login\/?$/.test(pathname) // one screen, no footer (D-196)

    useEffect(() => followSystemTheme(), [])

    return (
        <div className="App">
            <a href="#main-content" className="skip-link">Skip to content</a>
            <Navbar />
            <div
                id="main-content"
                tabIndex={-1}
                style={{ paddingTop: 'var(--chrome-h)' }}
            >
                <ErrorBoundary key={pathname}>
                    {children}
                </ErrorBoundary>
                {login ? null : <Footer />}
            </div>
        </div>
    )
}

AppLayout.propTypes = {
    children: PropTypes.node.isRequired,
}

function AppRoutes() {
    const location = useLocation()
    return (
        <Routes location={location} key={location.pathname}>
            <Route path="/"                           element={<R><Home /></R>} />
            <Route path="/about"                      element={<R><About /></R>} />
            <Route path="/journey"                    element={<R><Journey /></R>} />
            <Route path="/projects"                   element={<R><Projects /></R>} />
            <Route path="/projects/:slug"              element={<R><ProjectDetail /></R>} />
            <Route path="/blog"                       element={<R><Blog /></R>} />
            <Route path="/blog/:slug"                 element={<R><BlogPost /></R>} />
            <Route path="/updates"                    element={<R><Updates /></R>} />
            <Route path="/services"                   element={<R><Services /></R>} />
            <Route path="/services/:slug"             element={<R><ServiceDetail /></R>} />
            <Route path="/booknow"                    element={<R><BookNow /></R>} />
            <Route path="/support"                    element={<R><Support /></R>} />
            <Route path="/payment-success/:transactionId" element={<R><PaymentSuccess /></R>} />
            <Route path="/payment-success"            element={<R><PaymentSuccess /></R>} />
            <Route path="/frontend-development"       element={<R><ServiceDetail forcedSlug="frontend-development" /></R>} />
            <Route path="/backend-development"        element={<R><ServiceDetail forcedSlug="backend-development" /></R>} />
            <Route path="/full-stack-development"     element={<R><ServiceDetail forcedSlug="fullstack-development" /></R>} />
            <Route path="/ai-data-science-guidance"   element={<R><ServiceDetail forcedSlug="ai-data-guidance" /></R>} />
            {/* Removed pages (D-207). vercel.json redirects a direct visit; these catch links inside the app. */}
            <Route path="/contact"                    element={<Navigate to="/about#contact" replace />} />
            <Route path="/skills"                     element={<Navigate to="/#skills" replace />} />
            <Route path="/recruiter"                  element={<Navigate to="/about" replace />} />
            <Route path="/login"                      element={<R><Login /></R>} />
            <Route path="/my-activity"               element={<R><ActivityTimeline /></R>} />
            <Route path="/my-supports"                element={<Navigate to="/my-activity" replace />} />
            <Route path="/privacy"                    element={<R><Privacy /></R>} />
            <Route path="/terms"                      element={<R><Terms /></R>} />
            <Route path="/refund"                     element={<R><Refund /></R>} />
            {Kit ? <Route path="/_kit" element={<R><Kit /></R>} /> : null}
            <Route path="*"                           element={<R><NotFound /></R>} />
        </Routes>
    )
}

function App() {
    // Search (and its entries from every data file) is a lazy chunk, prefetched
    // on intent (D-056, D-125) and mounted only while open.
    const [searchOpen, setSearchOpen] = useState(false)
    const closeSearch = useCallback(() => setSearchOpen(false), [])

    // The static 404 has no search of its own: its Find link is /#find.
    useEffect(() => {
        if (window.location.hash !== '#find') return
        window.history.replaceState(window.history.state, '', window.location.pathname)
        setSearchOpen(true)
    }, [])

    // ⌘/Ctrl+K toggles; the navbar, footer and other parts open it with an event.
    useEffect(() => {
        const open = () => setSearchOpen(true)
        const onKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault()
                setSearchOpen((wasOpen) => !wasOpen)
            }
        }
        window.addEventListener('open-command-palette', open)
        window.addEventListener('keydown', onKeyDown)
        return () => {
            window.removeEventListener('open-command-palette', open)
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [])

    // The assistant's pill waits until the page has settled: it is never part of the first paint.
    const [pill, setPill] = useState(false)
    useEffect(() => {
        if (!CHAT_ENABLED) return undefined
        const show = () => setPill(true)
        if (!window.requestIdleCallback) {
            const timer = setTimeout(show, 1200)
            return () => clearTimeout(timer)
        }
        const idle = window.requestIdleCallback(show, { timeout: 2500 })
        return () => window.cancelIdleCallback(idle)
    }, [])

    // Chat: mounted on first open (the chunk was prefetched on intent).
    const [chat, setChat] = useState({ mounted: false, open: false, question: '', context: null, opener: null, opened: 0 })
    useEffect(() => {
        const onOpen = (event) => setChat({
            mounted: true,
            open: true,
            question: event.detail?.question || '',
            context: event.detail?.context || null,
            // Each open is new: the chat re-reads its context even if it was already open.
            opened: Date.now(),
            opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
        })
        window.addEventListener(OPEN_CHAT_EVENT, onOpen)
        return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen)
    }, [])
    const closeChat = useCallback(() => setChat((c) => ({ ...c, open: false, question: '' })), [])

    // Prefetch on intent, not at idle (D-125): holding ⌘/Ctrl (the K follows)
    // or hovering a Find button. The keydown above still opens it on
    // the first ⌘K even if the chunk has not arrived; Suspense covers the gap.
    useEffect(() => {
        let fetched = false
        const prefetch = () => {
            if (fetched) return
            fetched = true
            loadSearchDialog().catch(() => { fetched = false })
        }
        const onKeyDown = (e) => {
            if (e.key === 'Meta' || e.key === 'Control') prefetch()
        }
        window.addEventListener('keydown', onKeyDown, { passive: true })
        window.addEventListener('prefetch-command-palette', prefetch)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('prefetch-command-palette', prefetch)
        }
    }, [])

    // Initialize analytics silently in the background
    useEffect(() => {
        initializeAnalytics()
    }, [])

    return (
        <>
            <Router>
            <ScrollManager />
            <AnalyticsRouteTracker />
            <BackendWarmup />
            {searchOpen ? (
                <Suspense fallback={null}>
                    <SearchDialog onClose={closeSearch} />
                </Suspense>
            ) : null}
            {pill ? <Suspense fallback={null}><AskPill open={chat.open} /></Suspense> : null}
            {chat.mounted ? (
                <Suspense fallback={null}>
                    <ChatSurface open={chat.open} question={chat.question} context={chat.context} opened={chat.opened} onClose={closeChat} returnFocusTo={chat.opener} />
                </Suspense>
            ) : null}
            <NetworkStatusBanner />
            <Toaster
                position="top-center"
                reverseOrder={false}
                // D-167: toasts settle just under the bar, never over the navigation.
                containerStyle={{ top: 'calc(var(--chrome-h) + env(safe-area-inset-top, 0px) + 8px)' }}
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: 'var(--panel)',
                        color: 'var(--strong)',
                        border: '1px solid var(--control)',
                        borderRadius: 'var(--r-card)',
                        boxShadow: 'none',
                        padding: '12px 16px',
                        fontSize: '14px',
                        fontWeight: '400',
                    },
                    success: {
                        iconTheme: {
                            primary: 'var(--ink)',
                            secondary: 'var(--panel)',
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: 'var(--error)',
                            secondary: 'var(--panel)',
                        },
                    },
                    loading: {
                        iconTheme: {
                            primary: 'var(--ink)',
                            secondary: 'var(--line)',
                        },
                    },
                }}
            >
                {/* D-148: the site's own arrival and exit (index.css toast-in /
                    toast-out), not the library's default bounce. */}
                {(t) => (
                    <ToastBar
                        toast={t}
                        style={{
                            ...t.style,
                            animation: t.visible
                                ? 'toast-in var(--t-enter) var(--ease-enter) both'
                                : 'toast-out var(--t-fast) var(--ease-ui) both',
                        }}
                    />
                )}
            </Toaster>
            {/* Last resort if the shell itself fails; pages have their own
                boundary inside AppLayout. */}
            <ErrorBoundary>
                <AppLayout>
                    <AppRoutes />
                </AppLayout>
            </ErrorBoundary>

            </Router>
        </>
    )
}

export default App
