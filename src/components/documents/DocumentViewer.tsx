// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import './documentViewer.css'

type DocumentViewerProps = {
    title: string
    /** The full-quality file, for Download. */
    original: string
    /** The light copy on screen. */
    view: string
    /** Its width and height, so the popup has its final shape before it loads. */
    size?: number[]
    onClose: () => void
    /** One of a set: -1 shows the one before, 1 the next. */
    onStep?: (by: number) => void
}

const MAX_ZOOM = 5
/** A small scan may grow this far past its own pixels to fill the popup. */
const MAX_FIT = 1.6

/** Where a point of the document must stay on screen while the zoom changes. */
type Anchor = { fx: number; fy: number; x: number; y: number }

/** One document over the page: whole at first, then click, pinch or Ctrl and wheel to zoom. */
export default function DocumentViewer({ title, original, view, size, onClose, onStep }: DocumentViewerProps) {
    const dialog = useRef<HTMLDialogElement>(null)
    const closeButton = useRef<HTMLButtonElement>(null)
    const stage = useRef<HTMLDivElement>(null)
    const paper = useRef<HTMLButtonElement>(null)
    const anchor = useRef<Anchor | null>(null)
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
    const [natural, setNatural] = useState(size ?? [1200, 850])
    const [box, setBox] = useState([0, 0])
    const [zoom, setZoom] = useState(1)

    // The next picture of the set starts like the first: whole, and loading.
    const [current, setCurrent] = useState(view)
    if (current !== view) {
        setCurrent(view)
        setNatural(size ?? [1200, 850])
        setZoom(1)
        setStatus('loading')
    }
    // For the listeners below, which are added once.
    const step = useRef<DocumentViewerProps['onStep']>(undefined)
    useLayoutEffect(() => { step.current = zoom > 1.01 ? undefined : onStep })

    const [width, height] = natural
    const fit = Math.max(0, Math.min(box[0] / width, box[1] / height, MAX_FIT))
    // Enough to read the small print, whatever the screen.
    const readable = Math.min(3, Math.max(1.8, 1.25 / (fit || 1)))

    useLayoutEffect(() => {
        const node = dialog.current
        if (!node) return undefined
        const root = document.documentElement
        const { overflow, paddingRight } = root.style
        // The scrollbar's room is kept, so the page behind does not move.
        const bar = window.innerWidth - root.clientWidth
        node.showModal()
        closeButton.current?.focus()
        root.style.overflow = 'hidden'
        if (bar) root.style.paddingRight = `${bar}px`
        // Shortcuts of the page behind stay asleep.
        const quiet = (event: KeyboardEvent) => {
            event.stopPropagation()
            const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
            if (!by || !step.current || event.altKey || event.ctrlKey || event.metaKey) return
            event.preventDefault()
            step.current(by)
        }
        node.addEventListener('keydown', quiet)
        return () => {
            node.removeEventListener('keydown', quiet)
            root.style.overflow = overflow
            root.style.paddingRight = paddingRight
            node.close()
        }
    }, [])

    // The room for the document, again on a resize or when the phone turns.
    useLayoutEffect(() => {
        const node = stage.current
        if (!node) return undefined
        const measure = () => {
            const margin = node.offsetWidth < 640 ? 16 : 32
            setBox([node.offsetWidth - margin, node.offsetHeight - margin])
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    const zoomTo = useCallback((next: (now: number) => number, x: number, y: number) => {
        const sheet = paper.current?.getBoundingClientRect()
        if (!sheet?.width) return
        anchor.current = { fx: (x - sheet.left) / sheet.width, fy: (y - sheet.top) / sheet.height, x, y }
        setZoom((now) => Math.min(MAX_ZOOM, Math.max(1, next(now))))
    }, [])
    useLayoutEffect(() => {
        const point = anchor.current
        const sheet = paper.current?.getBoundingClientRect()
        anchor.current = null
        if (!point || !sheet || !stage.current) return
        stage.current.scrollLeft += sheet.left + point.fx * sheet.width - point.x
        stage.current.scrollTop += sheet.top + point.fy * sheet.height - point.y
    }, [zoom])

    // Pinch, and Ctrl and wheel (a trackpad's pinch). Not passive: the browser
    // would zoom the whole page, and the Close button off the screen with it.
    useEffect(() => {
        const node = stage.current
        if (!node) return undefined
        let gap = 0
        let swipe: Touch | null = null
        const span = ([a, b]: TouchList | Touch[]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
        const onTouch = (event: TouchEvent) => {
            // One finger across a whole picture: the next or the one before.
            if (event.type === 'touchstart') swipe = event.touches.length === 1 ? event.touches[0] : null
            else if (event.type === 'touchend' && swipe) {
                const dx = event.changedTouches[0].clientX - swipe.clientX
                const dy = event.changedTouches[0].clientY - swipe.clientY
                swipe = null
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step.current?.(dx < 0 ? 1 : -1)
            }
            if (event.touches.length !== 2) { gap = 0; return }
            event.preventDefault()
            const [a, b] = [...event.touches]
            const now = span([a, b])
            if (gap) {
                const ratio = now / gap
                zoomTo((zoomed) => zoomed * ratio, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
            }
            gap = now
        }
        const onWheel = (event: WheelEvent) => {
            if (!event.ctrlKey) return
            event.preventDefault()
            const ratio = Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.005))
            zoomTo((zoomed) => zoomed * ratio, event.clientX, event.clientY)
        }
        const touches = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const
        touches.forEach((type) => node.addEventListener(type, onTouch, { passive: false }))
        node.addEventListener('wheel', onWheel, { passive: false })
        return () => {
            touches.forEach((type) => node.removeEventListener(type, onTouch))
            node.removeEventListener('wheel', onWheel)
        }
    }, [zoomTo])

    // The second half of a double click on the link lands in the new popup:
    // it must not close it, zoom it or start a download.
    const openedAt = useRef(0)
    useEffect(() => { openedAt.current = performance.now() }, [])
    const onEarlyClick = (event: MouseEvent) => {
        if (event.detail < 2 || performance.now() - openedAt.current > 600) return
        event.preventDefault()
        event.stopPropagation()
    }

    // A mouse drags the zoomed document; a finger scrolls it natively.
    const drag = useRef({ on: false, moved: false, x: 0, y: 0 })
    const onPointerDown = (event: PointerEvent) => {
        drag.current = { on: event.pointerType === 'mouse' && event.button === 0, moved: false, x: event.clientX, y: event.clientY }
    }
    const onPointerMove = (event: PointerEvent) => {
        const from = drag.current
        if (!from.on || !stage.current || !event.buttons) return
        if (!from.moved && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 4) return
        from.moved = true
        stage.current.scrollLeft -= event.clientX - from.x
        stage.current.scrollTop -= event.clientY - from.y
        from.x = event.clientX
        from.y = event.clientY
    }
    const onZoom = (event: MouseEvent) => {
        if (drag.current.moved) { drag.current.moved = false; return }
        const area = stage.current?.getBoundingClientRect()
        if (!area) return
        // From the keyboard there is no point, so the middle stays.
        const [x, y] = event.detail ? [event.clientX, event.clientY] : [area.left + area.width / 2, area.top + area.height / 2]
        zoomTo((now) => (now > 1.01 ? 1 : readable), x, y)
    }

    const zoomed = zoom > 1.01
    const extension = original.split('.').pop()
    return createPortal(
        <dialog
            ref={dialog}
            className="dv"
            aria-label={title}
            // A set keeps one shape, so its buttons stay under the pointer.
            style={{ '--ratio': onStep ? 4 / 3 : width / height } as CSSProperties}
            onClickCapture={onEarlyClick}
            onCancel={(event) => { event.preventDefault(); onClose() }}
            onClose={() => { if (!dialog.current?.open) onClose() }}
            // Only the dimmed page around the panel is the dialog itself.
            onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
            <div className="dv__panel">
                <header className="dv__head">
                    <h2 className="dv__title" aria-live={onStep ? 'polite' : undefined}>{title}</h2>
                    <a className="ds-button ds-button--outline dv__download" href={original} download={`${title}.${extension}`} aria-label={`Download ${title}`}>
                        <Download aria-hidden="true" /><span>Download</span>
                    </a>
                    <button ref={closeButton} type="button" className="dv__close" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button>
                </header>
                <div ref={stage} className="dv__stage" data-zoomed={zoomed || undefined} aria-busy={status === 'loading'}>
                    {status === 'failed' ? (
                        <p className="dv__note" role="alert">
                            This document could not load. <a className="ds-text-link" href={original} target="_blank" rel="noopener noreferrer">Open the file<span className="sr-only"> (opens in a new tab)</span></a>
                        </p>
                    ) : (
                        <button
                            ref={paper}
                            type="button"
                            className="dv__paper"
                            data-status={status}
                            aria-label={`${zoomed ? 'Zoom out of' : 'Zoom in on'} ${title}`}
                            style={{ width: width * fit * zoom, height: height * fit * zoom }}
                            onPointerDown={onPointerDown}
                            onPointerMove={onPointerMove}
                            onClick={onZoom}
                        >
                            <img
                                key={view}
                                src={view}
                                alt=""
                                draggable={false}
                                decoding="async"
                                onLoad={({ currentTarget: img }) => { setNatural([img.naturalWidth, img.naturalHeight]); setStatus('ready') }}
                                onError={() => setStatus('failed')}
                            />
                        </button>
                    )}
                    {status === 'loading' ? <p className="dv__note dv__note--loading" role="status">Loading the document</p> : null}
                </div>
                {onStep ? (
                    <>
                        <button type="button" className="dv__step" aria-label="Previous" onClick={() => onStep(-1)}><ChevronLeft aria-hidden="true" /></button>
                        <button type="button" className="dv__step dv__step--next" aria-label="Next" onClick={() => onStep(1)}><ChevronRight aria-hidden="true" /></button>
                    </>
                ) : null}
            </div>
        </dialog>,
        document.body,
    )
}
