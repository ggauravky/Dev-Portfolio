// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// A native <details> that opens and closes smoothly (D-245). Without the script,
// or when the browser's own search opens it, it is the plain control.

import { useEffect, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { unfold } from '../../lib/unfold'
import '../../styles/unfold.css'

type Props = { id?: string; className?: string; summary: ReactNode; children: ReactNode }

export default function Disclosure({ id, className, summary, children }: Props) {
    const details = useRef<HTMLDetailsElement>(null)
    const panel = useRef<HTMLDivElement>(null)

    // A link to it opens it.
    useEffect(() => {
        if (!id) return undefined
        const openLinked = () => {
            if (window.location.hash === `#${id}` && details.current) details.current.open = true
        }
        openLinked()
        window.addEventListener('hashchange', openLinked)
        return () => window.removeEventListener('hashchange', openLinked)
    }, [id])

    const toggle = (event: MouseEvent) => {
        const el = details.current
        const body = panel.current
        if (!el || !body) return
        event.preventDefault()
        const open = !el.open || el.hasAttribute('data-closing')
        // The sign on the row turns when the movement starts, not when it ends.
        el.toggleAttribute('data-closing', !open)
        if (open && !el.open) body.setAttribute('data-shut', '')
        unfold(body, open, {
            reveal: () => { el.open = true },
            conceal: () => {
                el.open = false
                el.removeAttribute('data-closing')
                // Ready for the browser's own search, which only sets `open`.
                body.removeAttribute('data-shut')
            },
        })
    }

    return (
        <details ref={details} id={id} className={className}>
            <summary onClick={toggle}>{summary}</summary>
            <div ref={panel} className="ds-unfold"><div>{children}</div></div>
        </details>
    )
}
