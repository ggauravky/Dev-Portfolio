// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The footer's GitHub line (D-175): the real last-year count, a 26-week
// heatmap drawn from the real daily counts, the last contribution and how fresh
// the value is. Reads the one shared last-known-good store (D-094): no fetch of
// its own, no extra polling. Without daily data (the committed seed, or a
// failed refresh) the grid keeps its exact size and says why it is empty.

import { useMemo, useRef } from 'react'
import { siteStatus } from '../../data/siteStatus'
import { formatGitHubDay, numberFormat, useGitHubActivity, useGitHubRefreshState } from '../../lib/liveStatus'
import { hasFinePointer } from '../../lib/motion'
import TextLink from '../ui/TextLink'

const DAY_MS = 86_400_000
const PLACEHOLDER_DAYS = 182
const syncFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const dateOnly = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })

const isoFromMs = (ms) => new Date(ms).toISOString().slice(0, 10)

/** Four levels from the quartiles of the active days (0 = none). */
function levelsOf(days) {
    const active = days.filter((n) => n > 0).sort((a, b) => a - b)
    if (!active.length) return days.map(() => 0)
    const q = (p) => active[Math.min(active.length - 1, Math.floor(p * active.length))]
    const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)]
    return days.map((n) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4))
}

function buildGrid(value) {
    const real = Array.isArray(value?.days) && value.days.length > 0
    const endIso = real ? value.asOf : isoFromMs(Date.now())
    const end = Date.parse(`${endIso}T00:00:00Z`)
    const days = real ? value.days : Array(PLACEHOLDER_DAYS).fill(0)
    const start = end - (days.length - 1) * DAY_MS
    const offset = new Date(start).getUTCDay() // weeks start on Sunday, as on GitHub
    const levels = real ? levelsOf(days) : days
    const cells = days.map((count, i) => ({ count, level: levels[i], iso: isoFromMs(start + i * DAY_MS) }))
    let busiest = null
    if (real) cells.forEach((c) => { if (c.count > 0 && (!busiest || c.count > busiest.count)) busiest = c })
    return { real, offset, cells, weeks: Math.ceil((offset + days.length) / 7), busiest, total: days.reduce((a, b) => a + b, 0) }
}

const plural = (n, word) => `${numberFormat.format(n)} ${word}${n === 1 ? '' : 's'}`

export default function GitHubPulse() {
    const value = useGitHubActivity()
    const state = useGitHubRefreshState()
    const readoutRef = useRef(null)
    const grid = useMemo(() => buildGrid(value), [value])

    const hasCount = Number.isInteger(value?.count) && value.count >= 0
    const last = value?.lastActive ? `Last contribution ${formatGitHubDay(value.lastActive)}` : null
    const synced = value?.updatedAt ? new Date(value.updatedAt) : null
    let fresh = null
    if (synced) {
        if (value.source === 'seed') fresh = `saved copy from ${dateOnly.format(synced)}`
        else if (state === 'failed') fresh = `GitHub didn't answer; last synced ${dateOnly.format(synced)}`
        else fresh = `synced ${syncFormat.format(synced)} IST`
    }
    const meta = [last, fresh].filter(Boolean).join(' · ')

    const label = grid.real
        ? `GitHub contributions per day, last ${Math.round(grid.cells.length / 7)} weeks: ${plural(grid.total, 'contribution')}${grid.busiest ? `, busiest day ${formatGitHubDay(grid.busiest.iso)} with ${grid.busiest.count}` : ''}.`
        : 'GitHub daily activity is not available yet.'
    const empty = state === 'failed' ? 'Daily activity is unavailable right now' : 'Loading daily activity'

    // Fine pointers: the meta line reads out the day under the pointer.
    const onMove = (event) => {
        if (!grid.real || !readoutRef.current || !hasFinePointer()) return
        const i = event.target?.dataset?.i
        if (i === undefined) return
        const c = grid.cells[Number(i)]
        readoutRef.current.textContent = `${formatGitHubDay(c.iso)}: ${plural(c.count, 'contribution')}`
        readoutRef.current.parentElement.setAttribute('data-reading', '')
    }
    const onLeave = () => readoutRef.current?.parentElement.removeAttribute('data-reading')

    return (
        <div className="pulse">
            <p className="pulse__head">
                <TextLink href={siteStatus.links.github} external tone="paper">GitHub</TextLink>
                {hasCount ? <span className="pulse__count">{plural(value.count, 'contribution')} in the last year</span> : null}
            </p>
            <div className="pulse__frame">
                <div
                    className="pulse__map"
                    data-real={grid.real ? '' : undefined}
                    style={{ '--weeks': grid.weeks }}
                    role="img"
                    aria-label={label}
                    onPointerMove={onMove}
                    onPointerLeave={onLeave}
                >
                    {grid.offset ? <span className="pulse__pad" style={{ gridRow: `span ${grid.offset}` }} /> : null}
                    {grid.cells.map((c, i) => (
                        <span key={c.iso} className="pulse__cell" data-l={c.level} data-i={grid.real ? i : undefined} />
                    ))}
                </div>
                {grid.real ? null : <p className="pulse__empty">{empty}</p>}
            </div>
            <p className="pulse__meta">
                <span className="pulse__meta-text">{meta}</span>
                <span ref={readoutRef} className="pulse__readout" aria-hidden="true" />
            </p>
        </div>
    )
}
