// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Page entrances that the view transition doesn't cover (D-146, D-147).
// - First load of a route that has no static shell: the page head plays the
//   same opening sequence as the shells (rail → h1 → lede → first section;
//   the h1 and lede only rise, they never fade). Shell routes animate in CSS instead.
// - Back/Forward, and browsers without the View Transitions API: the new page
//   arrives (fade + 12px rise, MOTION.pageIn) under a still navbar and Ask pill.
// Web Animations only: no re-render, nothing left behind when it ends. If the
// route is still loading, the real page animates when it replaces the skeleton
// (capped, so a slow chunk is never waited on). Skipped on hash-only changes,
// under reduced motion and while a view transition (page or S7) is running.

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { ENTER_KEYFRAMES, MOTION, RISE_KEYFRAMES, STAGGER, playEnter, prefersReducedMotion } from '../../lib/motion'
import { isViewTransitionNavigation } from '../../lib/viewTransition'
import { isPageTransition } from './ViewTransitionRouter'

const WAIT_FOR_PAGE_MS = 3000

// Read once at boot, before React replaces the static shells.
const bootedFromShell = typeof document !== 'undefined'
    && (document.getElementById('route-shell') != null || document.documentElement.classList.contains('route-home'))

const currentPage = () => {
    const page = document.getElementById('main-content')?.firstElementChild
    return page && !page.classList.contains('colophon') ? page : null
}

function playOpening(page) {
    const head = page.querySelector('.pg-head')
    if (!head) {
        // No standard head to sequence: a gentle rise for the whole page (no
        // fade, so whatever is the LCP element is visible from its first paint).
        playEnter(page, { keyframes: RISE_KEYFRAMES })
        return
    }
    const parts = [
        head.querySelector('.pg-head__rail'),
        head.querySelector('h1'),
        head.querySelector('.pg-lede'),
        head.nextElementSibling,
    ].filter(Boolean)
    parts.forEach((el, i) => {
        playEnter(el, {
            delay: i * STAGGER.base,
            // The h1 and lede are LCP candidates: they rise but never fade.
            keyframes: el.tagName === 'H1' || el.classList.contains('pg-lede') ? RISE_KEYFRAMES : ENTER_KEYFRAMES,
        })
    })
}

const playArrival = (page) => playEnter(page, { duration: MOTION.pageIn })

function whenPageReady(play) {
    const page = currentPage()
    if (page && !page.classList.contains('pg-skel')) {
        play(page)
        return undefined
    }
    // Still on the loading skeleton: animate the page that replaces it.
    const main = document.getElementById('main-content')
    if (!main) return undefined
    const observer = new MutationObserver(() => {
        const next = currentPage()
        if (!next || next.classList.contains('pg-skel')) return
        observer.disconnect()
        play(next)
    })
    observer.observe(main, { childList: true })
    const timer = window.setTimeout(() => observer.disconnect(), WAIT_FOR_PAGE_MS)
    return () => {
        observer.disconnect()
        window.clearTimeout(timer)
    }
}

function RouteEnter() {
    const { pathname } = useLocation()
    const previous = useRef(null)

    useEffect(() => {
        const first = previous.current === null
        if (previous.current === pathname) return undefined
        previous.current = pathname
        if (prefersReducedMotion()) return undefined

        if (first) return bootedFromShell ? undefined : whenPageReady(playOpening)
        if (isPageTransition() || isViewTransitionNavigation()) return undefined
        return whenPageReady(playArrival)
    }, [pathname])

    return null
}

export default RouteEnter
