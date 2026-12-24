// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { documentOf } from '../../data/documents'
import DocumentViewer from './DocumentViewer'

type DocumentLinkProps = {
    /** The original file: what the link points to and what Download saves. */
    src: string
    /** The popup's heading. */
    title: string
    className?: string
    children: ReactNode
}

const KEY = 'gkyDocument'
const shown = (): unknown => window.history.state?.[KEY]

/**
 * A link to a certificate, letter or photo that opens it in a popup on this
 * page. Without JavaScript, or with Ctrl, Shift or the middle button, it is a
 * plain link to the file. The popup has a history entry, so Back closes it and
 * Forward opens it again.
 */
export default function DocumentLink({ src, title, className, children }: DocumentLinkProps) {
    const link = useRef<HTMLAnchorElement>(null)
    const [open, setOpen] = useState(false)
    const scroll = useRef(0)

    useEffect(() => {
        const sync = () => setOpen(shown() === src)
        sync() // a reload keeps the popup, as its history entry is still there
        window.addEventListener('popstate', sync)
        return () => window.removeEventListener('popstate', sync)
    }, [src])

    // Closed: back to the link, with the page where it was.
    const wasOpen = useRef(false)
    useEffect(() => {
        if (wasOpen.current && !open) {
            link.current?.focus({ preventScroll: true })
            if (Math.abs(window.scrollY - scroll.current) > 1) window.scrollTo({ top: scroll.current, behavior: 'instant' })
        }
        wasOpen.current = open
    }, [open])

    const onClick = (event: MouseEvent) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return
        event.preventDefault()
        if (shown()) return // a second quick click
        scroll.current = window.scrollY
        window.history.pushState({ ...(window.history.state ?? {}), [KEY]: src }, '')
        setOpen(true)
    }

    // The entry goes with the popup; its popstate closes the popup.
    const leaving = useRef(false)
    const close = useCallback(() => {
        if (leaving.current) return
        if (!shown()) { setOpen(false); return }
        leaving.current = true
        window.addEventListener('popstate', () => { leaving.current = false }, { once: true })
        window.history.back()
    }, [])

    const { view, size } = documentOf(src)
    return (
        <>
            <a ref={link} href={src} className={className} aria-haspopup="dialog" onClick={onClick}>{children}</a>
            {open ? <DocumentViewer title={title} original={src} view={view} size={size} onClose={close} /> : null}
        </>
    )
}
