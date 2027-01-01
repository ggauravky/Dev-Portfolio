// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import Button from '../controls/Button'

export type FeedItem = {
    id: string
    icon: LucideIcon
    title: ReactNode
    note?: ReactNode
    /** Shown to the right of the title, such as an amount. */
    value?: string
    time: string
    actions?: ReactNode
}

/** One row per event. A long list starts short and grows by `step`. */
export default function ActivityFeed({ items, step = 8 }: { items: FeedItem[]; step?: number }) {
    const [shown, setShown] = useState(step)
    const list = useRef<HTMLUListElement>(null)
    const firstNew = useRef(-1)
    const left = items.length - shown

    // The button may be gone after the last press, so the focus goes to the first new row.
    useEffect(() => {
        if (firstNew.current < 0) return
        ;(list.current?.children[firstNew.current] as HTMLElement | undefined)?.focus({ preventScroll: true })
        firstNew.current = -1
    }, [shown])

    return (
        <>
            <ul ref={list} className="ac-feed">
                {items.slice(0, shown).map(({ id, icon: Icon, title, note, value, time, actions }) => (
                    <li key={id} tabIndex={-1}>
                        <Icon aria-hidden="true" />
                        <div>
                            <p className="ac-feed__title"><span className="rd-title">{title}</span>{value ? <span className="ac-amount">{value}</span> : null}</p>
                            {note ? <p className="rd-note">{note}</p> : null}
                            {actions ? <div className="ac-actions">{actions}</div> : null}
                        </div>
                        <p className="ac-feed__time">{time}</p>
                    </li>
                ))}
            </ul>
            {left > 0 ? (
                <div className="ac-more">
                    <Button onClick={() => { firstNew.current = shown; setShown(shown + step) }}>Show {Math.min(step, left)} more</Button>
                    <p className="ac-feed__time">{shown} of {items.length}</p>
                </div>
            ) : null}
        </>
    )
}
