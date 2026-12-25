// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Page transitions (D-147). React Router's declarative <BrowserRouter> has no
// view-transition support (only its data routers do), so this is the same
// component (history + listen + <Router>) with one change: a link or
// navigate() (PUSH/REPLACE to a new path) commits inside
// document.startViewTransition. The next page downloads first, with the old one
// still live, so the screen is held only while React draws. The old page then
// fades out (index.css "PAGE CHANGES") and the new text comes in
// (src/lib/pageArrival.js, D-250). A newer change ends the last one.
//
// Plain update (as <BrowserRouter>, in a React transition) when:
// - Back/Forward (POP): ScrollManager restores the position at once;
// - only the hash or query changes (same page);
// - the S7 shared-element morph is already driving the transition;
// - the phone menu covers the page: its cloth is the transition (D-246);
// - reduced motion, a hidden tab or no View Transitions API (the new
//   page simply appears).

import { startTransition, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import PropTypes from 'prop-types'
import { Router, UNSAFE_createBrowserHistory as createBrowserHistory } from 'react-router-dom'
import { preloadRoute } from '../../lib/routeChunks'
import { canViewTransition } from '../../lib/viewTransition'

const WAIT_FOR_PAGE_MS = 800

let sequence = 0
let active = null

/** Every change, Back included, first ends the last one. */
function endLast() {
    window.pageArrival?.stop()
    active?.skipTransition()
    active = null
}

const currentPage = () => {
    const page = document.getElementById('main-content')?.firstElementChild
    return page && !page.classList.contains('ds-footer') ? page : null
}

// Wait (≤ 800 ms) for the new route to replace the old page and its loading
// skeleton, so the crossfade lands on real content. Timers, not rAF: rendering
// is paused during the update callback.
function waitForPage(previous) {
    return new Promise((resolve) => {
        const start = performance.now()
        const tick = () => {
            const page = currentPage()
            const ready = page && page !== previous && !page.classList.contains('page-loading')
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
        const id = ++sequence
        endLast()
        const samePage = next.location.pathname === pathRef.current
        pathRef.current = next.location.pathname
        // Behind the phone menu's cloth: draw the page now, then the cloth lifts (D-246).
        if (document.documentElement.classList.contains('menu-open')) {
            flushSync(() => setStateImpl(next))
            return
        }
        const animate = next.action !== 'POP'
            && !samePage
            && document.visibilityState === 'visible'
            && canViewTransition()
        if (!animate) {
            startTransition(() => setStateImpl(next))
            return
        }

        const show = () => {
            if (id !== sequence) return // a newer change took over while this one downloaded
            const previous = currentPage()
            const transition = document.startViewTransition(async () => {
                // Sync, so ScrollManager's scroll-to-top also lands before the new
                // snapshot is taken (the page arrives already at the top).
                flushSync(() => setStateImpl(next))
                await waitForPage(previous)
                if (id === sequence) window.pageArrival?.play(currentPage(), true)
            })
            active = transition
            transition.ready.catch(() => {}) // skipped by a newer change
            transition.finished.catch(() => {}).finally(() => { if (active === transition) { active = null } })
        }
        const slow = new Promise((resolve) => { window.setTimeout(resolve, WAIT_FOR_PAGE_MS) })
        void Promise.race([preloadRoute(next.location.pathname), slow]).then(show)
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
