// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, PointerEvent } from 'react'
import { Heart, Info } from 'lucide-react'
import Button from '../controls/Button'
import { SUPPORT_ACCENT, SUPPORT_NOTE } from '../../lib/pageHeads'
import './supportWork.css'

const EDGE = 12 // the least room between the note and the screen's edge
const LEAVE_MS = 140 // time for the pointer to cross from the button to the note

/**
 * "Support my work" with a note saying what it is and is not. A mouse or the
 * keyboard shows the note from the button; a finger has a small info button,
 * so tapping the button itself always goes to /support.
 * The first paint is repeated in scripts/route-shells.js: keep the two in step.
 */
export default function SupportWork() {
    const id = useId()
    const root = useRef<HTMLSpanElement>(null)
    const note = useRef<HTMLSpanElement>(null)
    const timer = useRef(0)
    const [open, setOpen] = useState(false)
    const [place, setPlace] = useState({ x: 0, above: false })

    const show = () => { window.clearTimeout(timer.current); setOpen(true) }
    const hide = () => { window.clearTimeout(timer.current); setOpen(false) }
    useEffect(() => () => window.clearTimeout(timer.current), [])

    // Under the button, or over it near the bottom, and never past an edge.
    useLayoutEffect(() => {
        if (!open) return undefined
        const fit = () => {
            const anchor = root.current?.getBoundingClientRect()
            const own = note.current
            if (!anchor || !own) return
            const room = document.documentElement.clientWidth - EDGE - own.offsetWidth
            const below = window.innerHeight - anchor.bottom
            setPlace({
                x: Math.max(EDGE, Math.min(anchor.left, room)) - anchor.left,
                above: below < own.offsetHeight + EDGE && anchor.top > below,
            })
        }
        fit()
        window.addEventListener('resize', fit)
        return () => window.removeEventListener('resize', fit)
    }, [open])

    useEffect(() => {
        if (!open) return undefined
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
        const onOutside = (event: Event) => { if (!root.current?.contains(event.target as Node)) hide() }
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onOutside)
        return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onOutside)
        }
    }, [open])

    const onEnter = (event: PointerEvent) => { if (event.pointerType === 'mouse') show() }
    const onLeave = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setOpen(false), LEAVE_MS)
    }
    const onFocus = (event: FocusEvent) => { if (event.target.matches('a:focus-visible')) show() }
    const onBlur = (event: FocusEvent) => { if (!root.current?.contains(event.relatedTarget as Node | null)) hide() }

    return (
        <span
            ref={root}
            className="su"
            style={{ '--accent-base': SUPPORT_ACCENT } as CSSProperties}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
            onFocus={onFocus}
            onBlur={onBlur}
        >
            <Button href="/support" icon={Heart} describedBy={id}>Support my work</Button>
            <button type="button" className="su__info" aria-label="What supporting means" aria-expanded={open} aria-controls={id} onClick={() => (open ? hide() : show())}>
                <Info aria-hidden="true" />
            </button>
            <span
                ref={note}
                id={id}
                role="tooltip"
                className="su__note"
                data-open={open || undefined}
                data-above={place.above || undefined}
                style={{ '--x': `${place.x}px` } as CSSProperties}
            >
                <span className="su__card">{SUPPORT_NOTE}</span>
            </span>
        </span>
    )
}
