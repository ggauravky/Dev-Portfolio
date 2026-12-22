// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// S5 cursor language (DESIGN.md). Fine pointers only, never under reduced motion.
// A small dot stays on the pointer; a thin ring trails it on a softer spring and
// shrinks on press (D-194). Together they change with what is underneath:
// - over links/buttons the ring grows a little;
// - over [data-cursor="View|Open|Copy|Drag"] (or an external link → "Open") it
//   becomes a labelled chip;
// - over text fields both hide, and the system I-beam shows;
// - over [data-cursor="heart"] (one collaborator row, D-164) it opens into a
//   small rose heart that beats gently, and folds back into the dot on leave.
// Only transform/opacity animate. The system cursor is hidden only while this
// component is mounted (html.has-cursor), so a crash restores it.

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { createSpring2D, useFinePointer, useReducedMotion } from '../../lib/motion'
import './Cursor.css'

const INTERACTIVE = 'a[href], button, [role="button"], summary, label, select, [data-cursor]'
const TEXT_FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]'
const DOT_SPRING = { stiffness: 900, damping: 56, mass: 0.6 }
const RING_SPRING = { stiffness: 240, damping: 26, mass: 0.7 } // just short of critical: trails, never wobbles

function resolveState(target) {
    if (!(target instanceof Element)) return { mode: 'default', label: '' }
    if (target.closest(TEXT_FIELD)) return { mode: 'text', label: '' }
    const labelled = target.closest('[data-cursor]')
    if (labelled) {
        const label = labelled.getAttribute('data-cursor') || ''
        // The heart covers the whole row, its link included, so moving between
        // the row's children never changes the mode.
        return label === 'heart' ? { mode: 'heart', label: '' } : { mode: 'chip', label }
    }
    const interactive = target.closest(INTERACTIVE)
    if (!interactive) return { mode: 'default', label: '' }
    if (interactive.matches('a[target="_blank"]')) return { mode: 'chip', label: 'Open' }
    if (interactive.matches(':disabled, [aria-disabled="true"]')) return { mode: 'default', label: '' }
    return { mode: 'link', label: '' }
}

const HEART_PATH = 'M12 20.6c-.3 0-.6-.1-.8-.3C7.4 17.1 3 13.4 3 8.9 3 6.2 5.1 4 7.7 4c1.7 0 3.2.9 4.3 2.3C13.1 4.9 14.6 4 16.3 4 18.9 4 21 6.2 21 8.9c0 4.5-4.4 8.2-8.2 11.4-.2.2-.5.3-.8.3Z'

function CursorFollower() {
    const rootRef = useRef(null)
    const leadRef = useRef(null)
    const ringRef = useRef(null)
    const labelRef = useRef(null)
    // Reset hook for a route change: the element under a still pointer may be
    // gone, and no pointermove arrives to say so (D-164).
    const resetRef = useRef(null)
    const { pathname } = useLocation()

    useEffect(() => {
        const root = rootRef.current
        const lead = leadRef.current
        const ring = ringRef.current
        const labelEl = labelRef.current
        if (!root || !lead || !ring || !labelEl) return undefined

        const html = document.documentElement
        html.classList.add('has-cursor')

        const follow = (el) => (x, y) => { el.style.transform = `translate3d(${x}px, ${y}px, 0)` }
        const springs = [createSpring2D(follow(lead), DOT_SPRING), createSpring2D(follow(ring), RING_SPRING)]

        let seen = false
        let lastTarget = null
        const setState = ({ mode, label }) => {
            root.dataset.mode = mode
            if (labelEl.textContent !== label) labelEl.textContent = label
        }

        const onMove = (event) => {
            if (event.pointerType !== 'mouse') return
            if (!seen) {
                seen = true
                springs.forEach((spring) => spring.jump(event.clientX, event.clientY))
                root.dataset.visible = 'true'
            } else {
                springs.forEach((spring) => spring.set(event.clientX, event.clientY))
            }
            if (event.target !== lastTarget) {
                lastTarget = event.target
                setState(resolveState(event.target))
            }
        }
        const onLeaveWindow = (event) => {
            if (!event.relatedTarget) root.dataset.visible = 'false'
        }
        const onEnterWindow = () => {
            if (seen) root.dataset.visible = 'true'
        }
        const onDown = () => { root.dataset.pressed = 'true' }
        const onUp = () => { root.dataset.pressed = 'false' }
        const reset = () => {
            lastTarget = null
            root.dataset.pressed = 'false'
            setState({ mode: 'default', label: '' })
        }
        resetRef.current = reset

        window.addEventListener('pointermove', onMove, { passive: true })
        document.addEventListener('mouseout', onLeaveWindow)
        document.addEventListener('mouseover', onEnterWindow)
        window.addEventListener('pointerdown', onDown, { passive: true })
        window.addEventListener('pointerup', onUp, { passive: true })
        window.addEventListener('pointercancel', reset, { passive: true })
        return () => {
            resetRef.current = null
            springs.forEach((spring) => spring.stop())
            html.classList.remove('has-cursor')
            window.removeEventListener('pointermove', onMove)
            document.removeEventListener('mouseout', onLeaveWindow)
            document.removeEventListener('mouseover', onEnterWindow)
            window.removeEventListener('pointerdown', onDown)
            window.removeEventListener('pointerup', onUp)
            window.removeEventListener('pointercancel', reset)
        }
    }, [])

    useEffect(() => {
        resetRef.current?.()
    }, [pathname])

    return (
        <div ref={rootRef} className="cursor" data-mode="default" data-visible="false" aria-hidden="true">
            <span ref={ringRef} className="cursor__layer"><span className="cursor__ring" /></span>
            <span ref={leadRef} className="cursor__layer">
                <span className="cursor__dot" />
                <span ref={labelRef} className="cursor__chip" />
                <span className="cursor__heart">
                    <svg viewBox="0 0 24 24" width="22" height="22" focusable="false">
                        <path d={HEART_PATH} />
                    </svg>
                </span>
            </span>
        </div>
    )
}

function Cursor() {
    const fine = useFinePointer()
    const reduced = useReducedMotion()
    if (!fine || reduced) return null
    return <CursorFollower />
}

export default Cursor
