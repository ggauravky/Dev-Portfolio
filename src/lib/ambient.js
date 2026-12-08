// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Ambient-loop controller (D-148). Infinite loops (the live-dot breath, the
// Ask pill's beam) cost paint and battery for nothing when nobody can see
// them. One shared IntersectionObserver flags offscreen [data-ambient]
// elements with [data-ambient-off]; one visibilitychange listener flags
// <html data-doc-hidden> for a hidden tab. CSS (src/index.css) pauses both.
// No React state: attributes only, so nothing re-renders.

import { useEffect } from 'react'

let io = null
let docListening = false

const syncDoc = () => {
    if (document.hidden) document.documentElement.setAttribute('data-doc-hidden', '')
    else document.documentElement.removeAttribute('data-doc-hidden')
}

function ensure() {
    if (typeof window === 'undefined') return false
    if (!docListening) {
        docListening = true
        syncDoc()
        document.addEventListener('visibilitychange', syncDoc)
    }
    if (!io && typeof IntersectionObserver === 'function') {
        io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) entry.target.removeAttribute('data-ambient-off')
                else entry.target.setAttribute('data-ambient-off', '')
            }
        }, { rootMargin: '64px 0px' })
    }
    return true
}

/** Watch one element; returns a stop function. */
export function watchAmbient(el) {
    if (!el || !ensure()) return () => {}
    if (!el.hasAttribute('data-ambient')) el.setAttribute('data-ambient', '')
    io?.observe(el)
    return () => {
        io?.unobserve(el)
        el.removeAttribute('data-ambient-off')
    }
}

/** React: pause the ambient loop on `ref` while it is offscreen or the tab is hidden. */
export function useAmbient(ref, enabled = true) {
    useEffect(() => {
        if (!enabled) return undefined
        return watchAmbient(ref.current)
    }, [ref, enabled])
}
