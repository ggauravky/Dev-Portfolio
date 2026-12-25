// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { documentOf } from '../../data/documents'
import DocumentViewer from './DocumentViewer'

type Picture = { src: string; title: string; size?: number[] }
type DocumentLinkProps = {
    /** The original file: what the link points to and what Download saves. */
    src: string
    /** The popup's heading. */
    title: string
    /** Its width and height, for a picture documents.js does not list. */
    size?: number[]
    /** The set it belongs to: the popup steps through them, this one included. */
    among?: Picture[]
    /** Needed only when one page links to the same file twice. */
    id?: string
    className?: string
    children: ReactNode
}

const KEY = 'gkyDocument'
const AT = 'gkyDocumentAt'
const shown = (): unknown => window.history.state?.[KEY]

/**
 * A link to a certificate, letter or photo that opens it in a popup on this
 * page. Without JavaScript, or with Ctrl, Shift or the middle button, it is a
 * plain link to the file. The popup has a history entry, so Back closes it and
 * Forward opens it again.
 */
export default function DocumentLink({ src, title, size, among, id = src, className, children }: DocumentLinkProps) {
    const link = useRef<HTMLAnchorElement>(null)
    const [open, setOpen] = useState(false)
    const [at, setAt] = useState(src)
    const scroll = useRef(0)

    useEffect(() => {
        const sync = () => {
            setOpen(shown() === id)
            setAt(window.history.state?.[AT] ?? src)
        }
        sync() // a reload keeps the popup, as its history entry is still there
        window.addEventListener('popstate', sync)
        return () => window.removeEventListener('popstate', sync)
    }, [id, src])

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
        window.history.pushState({ ...(window.history.state ?? {}), [KEY]: id, [AT]: src }, '')
        setAt(src)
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

    const set = among && among.length > 1 ? among : null
    const now = set?.find((picture) => picture.src === at) ?? { src, title, size }
    // The same history entry, so Back still closes the popup in one step.
    const step = (by: number) => {
        if (!set || !shown()) return
        const next = set[(set.indexOf(now) + by + set.length) % set.length].src
        window.history.replaceState({ ...window.history.state, [AT]: next }, '')
        setAt(next)
    }
    const file = documentOf(now.src)
    return (
        <>
            <a ref={link} href={src} className={className} aria-haspopup="dialog" onClick={onClick}>{children}</a>
            {open ? <DocumentViewer title={now.title} original={now.src} view={file.view} size={file.size ?? now.size} onClose={close} onStep={set ? step : undefined} /> : null}
        </>
    )
}
