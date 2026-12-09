// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The two hidden ways into the 404 note (D-164): typing the code anywhere on
// the page, or six taps on the small "404". Nothing on the page hints at either:
// no listener or style is put on the number itself.

import { createSequenceMatcher, createTapCounter } from '../../lib/easterEggs/secret.js'

const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'

function isEditable(target) {
    return target instanceof Element && Boolean(target.closest(EDITABLE))
}

/**
 * Listens while the 404 page is mounted. `onTrigger()` fires on either path.
 * Returns { reset, destroy }.
 */
export function mountTriggers({ rail, onTrigger, doc = document }) {
    const sequence = createSequenceMatcher()
    const taps = createTapCounter({ count: 6, idleMs: 5000 })

    const onKeyDown = (event) => {
        if (event.isComposing || event.repeat || event.defaultPrevented) return
        if (event.ctrlKey || event.metaKey || event.altKey) return
        if (typeof event.key !== 'string' || event.key.length !== 1) return
        if (isEditable(event.target)) return
        if (sequence.push(event.key)) {
            taps.reset()
            onTrigger()
        }
    }

    // pointerup is one stream for mouse, pen and touch, so a tap is never
    // counted twice (as touch and as click), and it fires on plain text in iOS
    // Safari, where a delegated click may not.
    const onPointerUp = (event) => {
        if (!rail || !event.isPrimary || event.button !== 0) return
        if (!(event.target instanceof Node) || !rail.contains(event.target)) return
        if (taps.tap()) {
            sequence.reset()
            onTrigger()
        }
    }

    doc.addEventListener('keydown', onKeyDown)
    doc.addEventListener('pointerup', onPointerUp, { passive: true })

    const reset = () => {
        sequence.reset()
        taps.reset()
    }
    return {
        reset,
        destroy() {
            reset()
            doc.removeEventListener('keydown', onKeyDown)
            doc.removeEventListener('pointerup', onPointerUp)
        },
    }
}
