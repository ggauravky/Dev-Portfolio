// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Reveal - the one scroll reveal (DESIGN.md "Reveal rules", D-147).
// - Content is visible by default. CSS hides a [data-reveal] element only while
//   <html> has .reveal-armed and the element lacks [data-revealed], and a list
//   row only while it carries [data-reveal-pending] (src/index.css).
//   Attributes, not classes: React rewrites className on re-render.
// - Armed only when IntersectionObserver exists and reduced motion is off.
// - Anything on screen when a page mounts is shown at once and never animates.
// - Time-based, not scroll-scrubbed: when an element enters the viewport it
//   arrives over MOTION.reveal with the entrance curve, once. Entering from the
//   bottom it rises; entering from the top (scrolling back up past content that
//   was jumped over) it settles down. Items entering together get a short
//   stagger. No scroll listeners, no scroll hijacking.
// - Plays with the Web Animations API, so nothing is left behind afterwards
//   (rows keep no transform; hover previews stay positioned).
// - Fail-safe: if the observer never calls back, the whole system disarms and
//   everything is shown.

import { createElement, useLayoutEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { revealIsInstant } from '../lib/revealGate'
import { EASE_ENTER_CSS, MOTION, MOUNT_STAGGER, REVEAL_Y, STAGGER, prefersReducedMotion, revealKeyframes } from '../lib/motion'

const ARMED_CLASS = 'reveal-armed'
const WATCHDOG_MS = 1500
const MAX_STAGGER_STEPS = 4
const MAX_OWN_DELAY_MS = 160

const ROW_SELECTOR = 'main :is(.pg-row, .pj-row, .work-row, .note-row, .journey-row, .jr-entry)'

// Sections with content-visibility: auto (Home.css).
const DEFERRED_SELECTOR = '.home-section'

const pending = new Set()
let observer = null
let observerAlive = false
let armed = false
function show(el) {
    pending.delete(el)
    observer?.unobserve(el)
    if ('revealPending' in el.dataset) delete el.dataset.revealPending
    else el.dataset.revealed = ''
}

function reveal(el, from, delay) {
    show(el)
    if (typeof el.animate !== 'function') return
    const own = Math.min(Number(el.dataset.revealDelay) || 0, MAX_OWN_DELAY_MS)
    el.animate(revealKeyframes(from), {
        duration: MOTION.reveal,
        delay: own + delay,
        easing: EASE_ENTER_CSS,
        fill: 'backwards',
    })
}

function disarm() {
    armed = false
    document.documentElement.classList.remove(ARMED_CLASS)
    ;[...pending].forEach(show)
    pending.clear()
    observer?.disconnect()
    observer = null
}

function onIntersect(entries) {
    observerAlive = true
    const entering = entries.filter((entry) => entry.isIntersecting && pending.has(entry.target))
    if (!entering.length) return

    if (revealIsInstant()) {
        entering.forEach((entry) => show(entry.target))
        return
    }

    // From below: reading order. From above: nearest the content already on
    // screen first. Each group staggers on its own.
    const viewTop = entries[0].rootBounds?.top ?? 0
    const below = entering.filter((e) => e.boundingClientRect.top >= viewTop)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
    const above = entering.filter((e) => e.boundingClientRect.top < viewTop)
        .sort((a, b) => b.boundingClientRect.top - a.boundingClientRect.top)

    below.forEach((e, i) => reveal(e.target, REVEAL_Y, Math.min(i, MAX_STAGGER_STEPS) * STAGGER.tight))
    above.forEach((e, i) => reveal(e.target, -REVEAL_Y, Math.min(i, MAX_STAGGER_STEPS) * STAGGER.tight))
}

function arm() {
    if (armed) return true
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
        return false
    }
    // Trigger a little inside the bottom edge, so an arrival is seen, not missed.
    observer = new IntersectionObserver(onIntersect, { rootMargin: '0px 0px -8% 0px', threshold: 0 })
    observerAlive = false
    armed = true
    document.documentElement.classList.add(ARMED_CLASS)
    window.setTimeout(() => {
        if (armed && !observerAlive) disarm()
    }, WATCHDOG_MS)
    return true
}

// Every Reveal mounted in one React commit is settled together in a microtask
// (after the commit's layout effects, still before paint): all rect reads
// first, then all writes, so a page pays one layout instead of one forced
// reflow per element (PSI "Forced reflow", D-126). List rows are picked up
// here too, once each ("seen").
const mountQueue = new Set()
let mountScheduled = false
// The app's first settle is the first paint (route shell, LCP): never animated.
let firstSettle = true

function settleMounted() {
    mountScheduled = false
    const els = [...mountQueue]
    mountQueue.clear()
    if (!els.length) return
    const isArmed = arm()
    const limit = window.innerHeight

    // Forget rows left behind by the previous page.
    pending.forEach((el) => {
        if (el.isConnected) return
        pending.delete(el)
        observer?.unobserve(el)
    })

    // Reads. A box inside a deferred section (content-visibility, D-199) that is
    // itself below the screen is below it too; reading the box would force the
    // layout the section is there to avoid.
    const sectionBelow = new Map()
    const onScreen = (el) => {
        const section = el.closest(DEFERRED_SELECTOR)
        if (section) {
            if (!sectionBelow.has(section)) sectionBelow.set(section, section.getBoundingClientRect().top >= limit)
            if (sectionBelow.get(section)) return false
        }
        return el.getBoundingClientRect().top < limit
    }
    const rows = isArmed
        ? [...document.querySelectorAll(ROW_SELECTOR)].filter((row) => !('revealSeen' in row.dataset))
        : []
    const rowOnScreen = rows.map(onScreen)
    const elOnScreen = els.map((el) => !isArmed || onScreen(el))
    // Staggering (D-163): rows already on screen when a page is reached by
    // in-app navigation arrive in reading order, a beat apart, after the page
    // itself; a first load or a back/forward restore shows them at once.
    const choreograph = isArmed && !firstSettle && !revealIsInstant()
    firstSettle = false
    let onScreenIndex = 0

    // Writes.
    rows.forEach((row, i) => {
        row.dataset.revealSeen = ''
        if (rowOnScreen[i]) {
            if (choreograph && onScreenIndex < MOUNT_STAGGER.max && typeof row.animate === 'function') {
                row.animate(revealKeyframes(REVEAL_Y / 2), {
                    duration: MOTION.reveal,
                    delay: MOUNT_STAGGER.start + onScreenIndex * MOUNT_STAGGER.step,
                    easing: EASE_ENTER_CSS,
                    fill: 'backwards',
                })
            }
            onScreenIndex += 1
            return
        }
        row.dataset.revealPending = ''
        pending.add(row)
        observer.observe(row)
    })
    els.forEach((el, i) => {
        if (elOnScreen[i]) {
            el.dataset.revealed = ''
            return
        }
        pending.add(el)
        observer.observe(el)
    })
}

function Reveal({ as = 'div', delay = 0, className = '', children, ...rest }) {
    const ref = useRef(null)

    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return undefined
        mountQueue.add(el)
        if (!mountScheduled) {
            mountScheduled = true
            queueMicrotask(settleMounted)
        }
        return () => {
            mountQueue.delete(el)
            pending.delete(el)
            observer?.unobserve(el)
        }
    }, [])

    return createElement(
        as,
        {
            ref,
            'data-reveal': '',
            'data-reveal-delay': delay ? String(delay) : undefined,
            className: className || undefined,
            ...rest,
        },
        children,
    )
}

Reveal.propTypes = {
    as: PropTypes.elementType,
    delay: PropTypes.number,
    className: PropTypes.string,
    style: PropTypes.object,
    children: PropTypes.node,
}

export default Reveal
