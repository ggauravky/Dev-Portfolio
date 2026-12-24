// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Real documents behind an entry: a thumbnail, what it is, View and Download.
// View opens the browser's own dialog; without one, the link opens a new tab.

import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { X } from 'lucide-react'
import TextLink from '../controls/TextLink'
import './documents.css'

export type AboutDocument = {
    id: string
    title: string
    detail: string
    kind: string
    href: string
    thumb?: string
    width: number
    height: number
    download: string
    downloadHref?: string
}

function DocumentItem({ doc }: { doc: AboutDocument }) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [failed, setFailed] = useState(false)
    const [noThumb, setNoThumb] = useState(!doc.thumb)
    const titleId = `doc-${doc.id}-title`

    const open = (event: MouseEvent) => {
        const dialog = dialogRef.current
        if (!dialog || typeof dialog.showModal !== 'function') return
        event.preventDefault()
        setFailed(false)
        dialog.showModal()
    }
    const close = () => dialogRef.current?.close()

    return (
        <li className="dc">
            <span className="dc-thumb" aria-hidden="true">
                {noThumb ? doc.kind : <img src={doc.thumb} alt="" loading="lazy" decoding="async" onError={() => setNoThumb(true)} />}
            </span>
            <div>
                <p className="rd-title" id={titleId}>{doc.title}</p>
                <p className="rd-note">{doc.detail}</p>
                <p className="dc-actions">
                    <a href={doc.href} target="_blank" rel="noopener noreferrer" className="ds-text-link" onClick={open} aria-describedby={titleId}>
                        View<span className="sr-only"> document</span>
                    </a>
                    <a href={doc.downloadHref || doc.href} download={doc.download} className="ds-text-link" aria-describedby={titleId}>Download</a>
                </p>
            </div>

            <dialog
                ref={dialogRef}
                className="dc-dialog"
                aria-labelledby={`${titleId}-dialog`}
                onClick={(event) => { if (event.target === dialogRef.current) close() }}
            >
                <div className="dc-dialog__bar">
                    <p className="rd-title" id={`${titleId}-dialog`}>{doc.title}</p>
                    <button type="button" className="dc-dialog__close" onClick={close} aria-label={`Close ${doc.title}`}><X aria-hidden="true" /></button>
                </div>
                <div className="dc-dialog__frame">
                    {failed ? (
                        <p className="rd-note">This document could not be loaded. <TextLink href={doc.href} external>Open it in a new tab</TextLink></p>
                    ) : (
                        <img
                            src={doc.href}
                            alt={`${doc.title}, ${doc.detail}`}
                            width={doc.width}
                            height={doc.height}
                            loading="lazy"
                            decoding="async"
                            onError={() => setFailed(true)}
                        />
                    )}
                </div>
            </dialog>
        </li>
    )
}

export default function DocumentList({ documents, label }: { documents?: AboutDocument[]; label: string }) {
    if (!documents?.length) return null
    return <ul className="dc-list" aria-label={label}>{documents.map((doc) => <DocumentItem key={doc.id} doc={doc} />)}</ul>
}
