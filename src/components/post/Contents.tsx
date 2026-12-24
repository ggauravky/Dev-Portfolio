// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The contents of a post: a list beside the text on wide screens; below 1024px
// a bar under the navbar that opens the same list in a sheet.

import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { readFraction, useOnScroll } from './ReadingProgress'
import type { Heading } from './ReadingProgress'

type ContentsProps = { body: RefObject<HTMLElement>; headings: Heading[]; minutes: number }

/** A heading is current once it reaches the upper third of the screen. */
const READING_LINE = 0.3

function usePlace({ body, headings, minutes }: ContentsProps) {
    const [place, setPlace] = useState({ current: 0, left: minutes, started: false })
    const update = () => {
        if (!body.current) return
        const tops = headings.map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity)
        const fraction = readFraction(body.current)
        const next = {
            // At the very end the last section may be too short to reach the line.
            current: fraction === 1 ? headings.length - 1 : Math.max(0, tops.filter((top) => top <= window.innerHeight * READING_LINE).length - 1),
            left: Math.ceil(minutes * (1 - fraction)),
            started: tops[0] < 60,
        }
        setPlace((old) => (old.current === next.current && old.left === next.left && old.started === next.started ? old : next))
    }
    useOnScroll(update)
    // The headings arrive after the first render of an old post.
    useEffect(update, [headings]) // eslint-disable-line react-hooks/exhaustive-deps
    return place
}

const minutesLeft = (left: number) => (left > 0 ? `${left} min left` : 'Finished')

function List({ headings, current, onPick }: { headings: Heading[]; current: number; onPick?: () => void }) {
    return (
        <ol className="po-contents__list">
            {headings.map(({ id, text }, index) => (
                <li key={id}>
                    <a href={`#${id}`} aria-current={index === current ? 'location' : undefined} onClick={onPick}>{text}</a>
                </li>
            ))}
        </ol>
    )
}

export default function Contents(props: ContentsProps) {
    const { headings } = props
    const { current, left, started } = usePlace(props)
    const rail = useRef<HTMLDivElement>(null)
    const sheet = useRef<HTMLDialogElement>(null)

    // A list taller than the screen follows the reader.
    useEffect(() => {
        const box = rail.current
        const item = box?.querySelector<HTMLElement>('[aria-current]')
        if (!box || !item || box.scrollHeight <= box.clientHeight) return
        box.scrollTo({ top: item.offsetTop - box.clientHeight / 2 })
    }, [current])

    if (headings.length < 3) return null

    const open = () => {
        sheet.current?.showModal()
        sheet.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' })
    }
    const close = () => sheet.current?.close()
    const closeOutside = (event: MouseEvent) => { if (event.target === sheet.current) close() }

    return (
        <>
            <nav className="po-rail" aria-label="Contents">
                <p className="po-contents__head"><span>Contents</span><span>{minutesLeft(left)}</span></p>
                <div ref={rail} className="po-rail__scroll"><List headings={headings} current={current} /></div>
            </nav>

            <div className="po-bar" data-shown={started || undefined}>
                <button type="button" onClick={open} aria-haspopup="dialog" aria-label={`Contents. Now reading: ${headings[current]?.text}`}>
                    <span>{headings[current]?.text}</span>
                    <ChevronDown aria-hidden="true" />
                </button>
            </div>
            <dialog ref={sheet} className="po-sheet" aria-label="Contents" onClick={closeOutside}>
                <div className="po-sheet__box">
                    <p className="po-contents__head">
                        <span>Contents</span><span>{minutesLeft(left)}</span>
                        <button type="button" className="ds-icon-button" onClick={close} aria-label="Close contents"><X aria-hidden="true" /></button>
                    </p>
                    <List headings={headings} current={current} onPick={close} />
                </div>
            </dialog>
        </>
    )
}
