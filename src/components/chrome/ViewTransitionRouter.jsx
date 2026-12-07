// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Page transitions (D-147). React Router's declarative <BrowserRouter> has no
// view-transition support (only its data routers do), so this is the same
// component (history + listen + <Router>) with one change: a link or
// navigate() (PUSH/REPLACE to a new path) commits inside
// document.startViewTransition. The browser holds the old page on screen
// until the new one has rendered, then crossfades them (index.css
// "Page transitions"): no blank frame, no layout shift, and the navbar and
// Ask pill are their own still groups.
//
// Plain update (as <BrowserRouter>, in a React transition) when:
// - Back/Forward (POP): ScrollManager restores the position at once;
// - only the hash or query changes (same page);
// - the S7 shared-element morph is already driving the transition;
// - reduced motion, a hidden tab or no View Transitions API (RouteEnter then
//   plays an entrance on the new page instead).

import { startTransition, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import PropTypes from 'prop-types'
import { Router, UNSAFE_createBrowserHistory as createBrowserHistory } from 'react-router-dom'
import { canViewTransition, isViewTransitionNavigation } from '../../lib/viewTransition'

const PAGE_CLASS = 'vt-page'
const WAIT_FOR_PAGE_MS = 800

let pageTransition = false
let sequence = 0
/** True while a page transition runs (RouteEnter skips its fallback entrance). */
export const isPageTransition = () => pageTransition

const currentPage = () => {
    const page = document.getElementById('main-content')?.firstElementChild
    return page && !page.classList.contains('colophon') ? page : null
}

// Wait (≤ 800 ms) for the new route to replace the old page and its loading
// skeleton, so the crossfade lands on real content. Timers, not rAF: rendering
// is paused during the update callback.
function waitForPage(previous) {
    return new Promise((resolve) => {
        const start = performance.now()
        const tick = () => {
            const page = currentPage()
            const ready = page && page !== previous && !page.classList.contains('pg-skel')
            if (ready || performance.now() - start > WAIT_FOR_PAGE_MS) resolve()
            else window.setTimeout(tick, 16)
        }
        tick()
    })
}

function ViewTransitionRouter({ basename, children }) {
    const historyRef = useRef(null)
    if (historyRef.current == null) {
        historyRef.current = createBrowserHistory({ window, v5Compat: true })
    }
    const history = historyRef.current
    const [state, setStateImpl] = useState({ action: history.action, location: history.location })
    const pathRef = useRef(history.location.pathname)

    const setState = useCallback((next) => {
        const samePage = next.location.pathname === pathRef.current
        pathRef.current = next.location.pathname
        const animate = next.action !== 'POP'
            && !samePage
            && !isViewTransitionNavigation()
            && document.visibilityState === 'visible'
            && canViewTransition()
        if (!animate) {
            startTransition(() => setStateImpl(next))
            return
        }

        const root = document.documentElement
        const previous = currentPage()
        const id = ++sequence
        pageTransition = true
        root.classList.add(PAGE_CLASS)
        const transition = document.startViewTransition(async () => {
            // Sync, so ScrollManager's scroll-to-top also lands before the new
            // snapshot is taken (the page arrives already at the top).
            flushSync(() => setStateImpl(next))
            await waitForPage(previous)
        })
        transition.finished.catch(() => {}).finally(() => {
            if (id !== sequence) return // a newer navigation owns the flags
            pageTransition = false
            root.classList.remove(PAGE_CLASS)
        })
    }, [])

    useLayoutEffect(() => history.listen(setState), [history, setState])

    return (
        <Router
            basename={basename}
            location={state.location}
            navigationType={state.action}
            navigator={history}
        >
            {children}
        </Router>
    )
}

ViewTransitionRouter.propTypes = {
    basename: PropTypes.string,
    children: PropTypes.node,
}

export default ViewTransitionRouter
