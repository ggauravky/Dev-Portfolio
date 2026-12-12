// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Documents attached to an About row (offer letter, completion certificate).
// Real files only (src/data/aboutData.js). Each entry: a real thumbnail, a
// title and issue line, "View" (an in-page <dialog>, focus-trapped by the
// browser, Esc or backdrop closes) and "Download". A missing image falls back
// to a typographic plate, and View still opens the file in a new tab.

import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { X } from 'lucide-react'

function DocThumb({ doc }) {
    const [broken, setBroken] = useState(false)
    if (broken || !doc.thumb) {
        return <span className="doc__thumb doc__thumb--plate" aria-hidden="true">{doc.kind}</span>
    }
    return (
        <span className="doc__thumb" aria-hidden="true">
            <img src={doc.thumb} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
        </span>
    )
}

DocThumb.propTypes = { doc: PropTypes.object.isRequired }

function DocumentItem({ doc }) {
    const dialogRef = useRef(null)
    const [failed, setFailed] = useState(false)
    const titleId = `doc-${doc.id}-title`

    const open = (event) => {
        const dialog = dialogRef.current
        // No <dialog> support: fall through to the link's own new-tab behaviour.
        if (!dialog || typeof dialog.showModal !== 'function') return
        event.preventDefault()
        setFailed(false)
        dialog.showModal()
    }
    const close = () => dialogRef.current?.close()

    return (
        <li className="doc">
            <DocThumb doc={doc} />
            <span className="doc__body">
                <span className="doc__kind">{doc.kind}</span>
                <span className="doc__title" id={titleId}>{doc.title}</span>
                <span className="doc__detail">{doc.detail}</span>
            </span>
            <span className="doc__actions">
                <a
                    href={doc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="doc__action"
                    onClick={open}
                    aria-describedby={titleId}
                >
                    View<span className="sr-only"> document</span>
                </a>
                <a
                    href={doc.downloadHref || doc.href}
                    download={doc.download}
                    className="doc__action doc__action--quiet"
                    aria-describedby={titleId}
                >
                    Download
                </a>
            </span>

            <dialog
                ref={dialogRef}
                className="doc-dialog"
                aria-labelledby={`${titleId}-dialog`}
                onClick={(event) => { if (event.target === dialogRef.current) close() }}
            >
                <div className="doc-dialog__bar">
                    <p className="doc-dialog__title" id={`${titleId}-dialog`}>{doc.title}</p>
                    <button type="button" className="doc-dialog__close" onClick={close} aria-label={`Close ${doc.title}`}>
                        <span className="doc-dialog__close-label" aria-hidden="true">Close <kbd>Esc</kbd></span>
                        <X size={20} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>
                <div className="doc-dialog__frame">
                    {failed ? (
                        <p className="doc-dialog__missing">
                            This document could not be loaded. <a href={doc.href} target="_blank" rel="noopener noreferrer">Open it in a new tab</a>.
                        </p>
                    ) : (
                        <img
                            src={doc.href}
                            alt={`${doc.title}, ${doc.detail}`}
                            width={doc.width}
                            height={doc.height}
                            decoding="async"
                            onError={() => setFailed(true)}
                        />
                    )}
                </div>
            </dialog>
        </li>
    )
}

DocumentItem.propTypes = { doc: PropTypes.object.isRequired }

function DocumentList({ documents, label }) {
    if (!documents?.length) return null
    return (
        <ul className="docs" aria-label={label}>
            {documents.map((doc) => <DocumentItem key={doc.id} doc={doc} />)}
        </ul>
    )
}

DocumentList.propTypes = {
    documents: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        detail: PropTypes.string,
        kind: PropTypes.string,
        href: PropTypes.string.isRequired,
        thumb: PropTypes.string,
        downloadHref: PropTypes.string,
        download: PropTypes.string,
        width: PropTypes.number,
        height: PropTypes.number,
    })),
    label: PropTypes.string,
}

export default DocumentList
