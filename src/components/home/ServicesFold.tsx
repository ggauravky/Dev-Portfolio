// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Home's Services show the first service; the rest are folded under a stitched
// edge (D-247). Everything is in the HTML, and only a page with script folds it
// (html.intro, home.css), so the first paint is already folded.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type ServicesFoldProps = {
    /** The rows that are folded away, as <li>s. */
    children: ReactNode
    /** The button while folded. */
    label: string
    /** The folded services by name. */
    names: string
}

/** Open for the rest of the visit, so Back from a service returns to the same page. */
const KEY = 'home-services-open'
const wasOpen = () => {
    try { return sessionStorage.getItem(KEY) === '1' } catch { return false }
}
const remember = (open: boolean) => {
    try {
        if (open) sessionStorage.setItem(KEY, '1')
        else sessionStorage.removeItem(KEY)
    } catch { /* private mode: it is folded next time */ }
}

export default function ServicesFold({ children, label, names }: ServicesFoldProps) {
    const [open, setOpen] = useState(wasOpen)
    const fold = useRef<HTMLDivElement>(null)
    const list = useRef<HTMLUListElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    /** Its height when it was pressed. Null when nothing was pressed. */
    const from = useRef<number | null>(null)
    const byKeyboard = useRef(false)
    const motion = useRef<typeof import('./foldMotion')>()
    const stop = useRef<() => void>()

    useEffect(() => {
        let gone = false
        let done: (() => void) | undefined
        import('./foldMotion').then((loaded) => {
            if (gone) return
            motion.current = loaded
            done = loaded.clearOfPill(button.current!)
        }).catch(() => { /* it opens without moving */ })
        return () => {
            gone = true
            done?.()
            stop.current?.()
        }
    }, [])

    const toggle = (keyboard: boolean) => {
        from.current = fold.current!.getBoundingClientRect().height
        byKeyboard.current = keyboard
        remember(!open)
        setOpen(!open)
    }

    useLayoutEffect(() => {
        list.current!.inert = !open
        if (from.current === null) return
        stop.current?.()
        stop.current = motion.current?.moveFold(fold.current!, open, from.current)
        from.current = null
        // The button has gone down past the new rows; the keyboard goes on from the first of them.
        if (open && byKeyboard.current) list.current!.querySelector('summary')?.focus({ preventScroll: true })
    }, [open])

    return (
        <>
            {/* The button does the same for the keyboard and screen readers. */}
            <div
                ref={fold}
                className="hm-fold"
                data-shut={open ? undefined : ''}
                onClick={open ? undefined : () => toggle(false)}
            >
                <ul ref={list} id="more-services" className="hm-rows">{children}</ul>
            </div>
            <div className="hm-edge" data-shut={open ? undefined : ''}>
                <button ref={button} type="button" aria-expanded={open} aria-controls="more-services" onClick={(event) => toggle(event.detail === 0)}>
                    {open ? 'Show less' : label}
                </button>
                <div className="hm-edge__names"><p>{names}</p></div>
            </div>
        </>
    )
}
