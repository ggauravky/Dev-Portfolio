// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Maximize2, X } from 'lucide-react'
import { POST_IMAGE_SIZES } from '../../data/postImageSizes'
import { useMoreRight } from '../../lib/moreRight'

export type PostImage = {
    id: string; src: string; alt: string; caption: string; credit: string; sourceUrl: string
    usageRights?: string
    /** A dense drawing: it keeps a readable width and scrolls sideways on a phone. */
    scroll?: boolean
}

/** A numbered figure. The picture is a button that opens it on the full screen. */
export default function Figure({ image, number }: { image: PostImage; number: number }) {
    const [failed, setFailed] = useState(false)
    const frame = useRef<HTMLDivElement>(null)
    const viewer = useRef<HTMLDialogElement>(null)
    useMoreRight(frame)

    const [width, height] = POST_IMAGE_SIZES[image.src] ?? []
    const label = `Figure ${number}.`
    const close = () => viewer.current?.close()
    const closeOutside = (event: MouseEvent) => { if (!(event.target as Element).closest('figcaption')) close() }

    return (
        <figure className="po-figure" data-dense={image.scroll || undefined}>
            <div className="po-figure__frame">
                <div ref={frame} className="po-figure__scroll">
                    {failed ? (
                        <p role="img" aria-label={image.alt} className="po-figure__failed">This figure could not load.</p>
                    ) : (
                        <button type="button" onClick={() => viewer.current?.showModal()} aria-label={`Enlarge figure ${number}: ${image.alt}`}>
                            <img src={image.src} alt="" width={width} height={height} loading="lazy" decoding="async" onError={() => setFailed(true)} />
                        </button>
                    )}
                </div>
                {failed ? null : <Maximize2 aria-hidden="true" className="po-figure__mark" />}
            </div>
            <figcaption>
                <span className="po-figure__number">{label}</span> {image.caption}{' '}
                <span className="po-figure__source">
                    Source: <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{image.credit}</a>
                    {image.usageRights === 'unverified' ? '. Usage rights unverified.' : ''}
                </span>
            </figcaption>
            <dialog ref={viewer} className="po-viewer" aria-label={`Figure ${number}`} onClick={closeOutside}>
                <button type="button" className="po-viewer__close" aria-label="Close figure"><X aria-hidden="true" /></button>
                <figure>
                    <div className="po-viewer__plate"><img src={image.src} alt={image.alt} width={width} height={height} loading="lazy" /></div>
                    <figcaption>{label} {image.caption}</figcaption>
                </figure>
            </dialog>
        </figure>
    )
}
