// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import TextLink from '../controls/TextLink'
import { siteStatus } from '../../data/siteStatus'
import { readLastKnownGood, refreshActivity } from '../../lib/githubActivity'
import { WEEKS, contributions, dayLabel, heatmap } from '../../lib/heatmap'

type Activity = { count: number; asOf: string; days?: number[] }
type Tip = { text: string; x: number; y: number }

const STEP = 15 // an 11px square and a 4px gap
const TOP = 24 // the month names
const WIDTH = WEEKS * STEP - 4
const HEIGHT = TOP + 7 * STEP - 4
const EMPTY = Array.from({ length: WEEKS * 7 }, (_, i) => ({ week: Math.floor(i / 7), row: i % 7, level: 0, count: 0, date: '' }))
const TIP_HALF = 104

/** The last year on GitHub. Loading, ready and failed keep one height. */
export default function HomeActivity() {
    const [activity, setActivity] = useState<Activity>(() => readLastKnownGood())
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
    const [tip, setTip] = useState<Tip | null>(null)
    const card = useRef<HTMLDivElement>(null)
    const scroller = useRef<HTMLDivElement>(null)

    useEffect(() => {
        let live = true
        let failed = false
        void refreshActivity(readLastKnownGood(), { onError: () => { failed = true } }).then((next: Activity) => {
            if (!live) return
            setActivity(next)
            setState(failed ? 'failed' : 'ready')
        })
        return () => { live = false }
    }, [])

    // The newest weeks are the ones in view.
    useEffect(() => {
        const el = scroller.current
        if (el) el.scrollLeft = el.scrollWidth
    }, [])

    const graph = useMemo(() => (activity.days ? heatmap(activity.days, activity.asOf) : null), [activity])
    const cells = graph?.cells ?? EMPTY
    const total = `${contributions(activity.count)} in the year to ${dayLabel(activity.asOf)}`

    const point = (event: PointerEvent<SVGSVGElement>) => {
        const index = (event.target as Element).getAttribute('data-day')
        const box = card.current?.getBoundingClientRect()
        if (index === null || !graph || !box) return setTip(null)
        const { count, date } = graph.cells[Number(index)]
        const square = (event.target as Element).getBoundingClientRect()
        const x = square.left - box.left + square.width / 2
        setTip({ text: `${contributions(count)} on ${dayLabel(date)}`, x: Math.min(Math.max(x, TIP_HALF), box.width - TIP_HALF), y: square.top - box.top })
    }

    return (
        <section className="hm-section" aria-labelledby="activity">
            <Reveal><SectionHeader id="activity" label="GitHub activity" link={{ label: 'GitHub', href: siteStatus.links.github, external: true }} /></Reveal>
            <Reveal className="hm-activity ds-inset" order={1}>
                <div className="hm-graph" ref={card} aria-busy={state === 'loading'}>
                    <div className="hm-graph__scroll" ref={scroller} role="group" aria-label="Activity graph" tabIndex={0} onScroll={() => setTip(null)}>
                        <svg
                            width={WIDTH}
                            height={HEIGHT}
                            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                            role="img"
                            aria-label={graph ? `Contributions per day. ${total}.` : 'Contributions per day, not loaded'}
                            className={state === 'loading' && !graph ? 'is-loading' : undefined}
                            onPointerMove={point}
                            onPointerDown={point}
                            onPointerLeave={() => setTip(null)}
                        >
                            {graph?.months.map(({ week, label }) => <text key={week} x={week * STEP} y={10}>{label}</text>)}
                            {cells.map(({ week, row, level }, i) => (
                                <rect key={i} data-day={i} data-level={level} x={week * STEP} y={TOP + row * STEP} width="11" height="11" rx="2" />
                            ))}
                        </svg>
                    </div>
                    <div className="hm-graph__foot">
                        <p>{total}</p>
                        <p className="hm-graph__scale" aria-hidden="true">
                            Less{[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)}More
                        </p>
                    </div>
                    {tip ? <span className="hm-graph__tip" aria-hidden="true" style={{ left: tip.x, top: tip.y }}>{tip.text}</span> : null}
                </div>
                <p className="hm-activity__note" role="status">
                    {state === 'failed' ? <>GitHub did not respond. <TextLink href={siteStatus.links.github} external>See the graph on GitHub</TextLink>.</> : null}
                </p>
            </Reveal>
        </section>
    )
}
