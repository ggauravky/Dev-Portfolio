// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The one copy button. Every copy action on the site uses it (D-230).
import { useEffect, useRef, useState } from 'react'
import { useCopy } from '../../lib/useCopy'
import './copy.css'

type CopyButtonProps = {
    /** The text to copy, or a function that reads it when the button is pressed. */
    value: string | (() => string)
    label?: string
    copiedLabel?: string
    /** What a screen reader calls the button. It must contain the label, if one is shown. */
    name?: string
    iconOnly?: boolean
    /** inline sits in a sentence; sm is 12px; md is a button's height. */
    size?: 'inline' | 'sm' | 'md'
    /** outline has its own border; quiet shows one on hover; part is a segment of a joined control. */
    look?: 'outline' | 'quiet' | 'part'
    /** Icon only: what the tooltip says before copying. */
    tip?: string
}

/** Both icons share one box. The tick is drawn by its stroke. */
function CopyIcon() {
    return (
        <svg className="ds-copy__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <g className="ds-copy__sheets">
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </g>
            <path className="ds-copy__tick" pathLength={1} d="M4 12.5 9.5 18 20 6.5" />
        </svg>
    )
}

/** Copying was refused: the text itself, selected, above everything and clear of the screen edges. */
function Fallback({ text, anchor, onClose }: { text: string; anchor: HTMLElement; onClose: () => void }) {
    const box = useRef<HTMLSpanElement>(null)
    const body = useRef<HTMLSpanElement>(null)

    useEffect(() => {
        const el = box.current
        if (!el || !body.current) return undefined
        el.showPopover?.()
        const place = () => {
            const at = anchor.getBoundingClientRect()
            const above = at.top - el.offsetHeight - 8
            const page = document.documentElement.clientWidth
            // Lined up with the button's outer edge, so it opens towards the middle.
            const left = at.left + at.right > page ? at.right - el.offsetWidth : at.left
            el.style.left = `${Math.max(8, Math.min(left, page - el.offsetWidth - 8))}px`
            el.style.top = `${above >= 8 ? above : at.bottom + 8}px`
        }
        place()
        window.getSelection()?.selectAllChildren(body.current)

        const outside = (event: Event) => {
            if (!(event.target instanceof Node && anchor.contains(event.target))) onClose()
        }
        // Before the chat and the dialogs, which close themselves on Escape.
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            event.stopPropagation()
            event.preventDefault()
            onClose()
        }
        window.addEventListener('pointerdown', outside, true)
        window.addEventListener('focusin', outside)
        window.addEventListener('keydown', escape, true)
        window.addEventListener('scroll', place, { capture: true, passive: true })
        window.addEventListener('resize', place)
        return () => {
            window.removeEventListener('pointerdown', outside, true)
            window.removeEventListener('focusin', outside)
            window.removeEventListener('keydown', escape, true)
            window.removeEventListener('scroll', place, { capture: true })
            window.removeEventListener('resize', place)
        }
    }, [text, anchor, onClose])

    return (
        <span ref={box} className="ds-copy__fallback" {...{ popover: 'manual' }}>
            <span className="ds-copy__fallback-title">Couldn’t copy</span>
            <span ref={body} className="ds-copy__fallback-text" tabIndex={0} role="group" aria-label="Text to copy">{text}</span>
        </span>
    )
}

export default function CopyButton({
    value, label = 'Copy', copiedLabel = 'Copied', name = /^copy\b/i.test(label) ? label : `Copy ${label}`, iconOnly = false, size = 'sm', look = 'quiet', tip,
}: CopyButtonProps) {
    const { state, turn, copy, reset } = useCopy()
    const [text, setText] = useState('')
    const root = useRef<HTMLSpanElement>(null)

    const press = () => {
        const next = typeof value === 'function' ? value() : value
        setText(next)
        void copy(next)
    }

    return (
        <span ref={root} className={`ds-copy ds-copy--${look} ds-copy--${size}${iconOnly ? ' ds-copy--icon' : ''}`} data-state={state}>
            {/* Two names for one shake: switching between them replays it without remounting the button. */}
            <button type="button" className="ds-copy__button" onClick={press} aria-label={name} data-shake={state === 'failed' ? turn % 2 : undefined}>
                <CopyIcon />
                {iconOnly ? null : (
                    <span className="ds-copy__labels" aria-hidden="true">
                        <span className="ds-copy__label">{label}</span>
                        {/* Drawn by CSS, so the text on the button always matches its name. */}
                        <span className="ds-copy__label ds-copy__label--copied" data-text={copiedLabel} />
                    </span>
                )}
                {state === 'copied' ? <span key={turn} className="ds-copy__ring" aria-hidden="true" /> : null}
            </button>
            {iconOnly ? (
                <span className="ds-copy__tips" aria-hidden="true">
                    {tip ? <span className="ds-copy__tip">{tip}</span> : null}
                    <span className="ds-copy__tip ds-copy__tip--copied">{copiedLabel}</span>
                </span>
            ) : null}
            {state === 'failed' && root.current ? <Fallback key={turn} text={text} anchor={root.current} onClose={reset} /> : null}
            <span role="status" className="sr-only">
                {state === 'copied' ? 'Copied' : null}
                {state === 'failed' ? 'Couldn’t copy. The text is selected so you can copy it yourself.' : null}
            </span>
        </span>
    )
}
