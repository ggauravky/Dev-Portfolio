// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Turns the daily counts of /api/github-activity into the squares of the Home graph.

const DAY_MS = 86_400_000
export const WEEKS = 53
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 0 for a day without contributions, then 1 to 4 by share of the busiest day. */
export const heatLevel = (count, max) => (count <= 0 || max <= 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4)))

/**
 * One square per day: week columns, Sunday on top, the last column holding `asOf`.
 * @param {number[]} days oldest first
 * @param {string} asOf ISO day of the last count
 * @returns {{ cells: { week: number, row: number, count: number, level: number, date: string }[], months: { week: number, label: string }[] }}
 *
 * The scale tops out at the 95th percentile, so one unusual day does not pale the rest.
 */
export function heatmap(days, asOf) {
    const end = Date.parse(`${asOf}T00:00:00Z`)
    const endRow = new Date(end).getUTCDay()
    const shown = days.slice(-((WEEKS - 1) * 7 + endRow + 1))
    const active = shown.filter((n) => n > 0).sort((a, b) => a - b)
    const top = active.length ? active[Math.ceil(active.length * 0.95) - 1] : 0
    const offset = (WEEKS - 1) * 7 + endRow - (shown.length - 1)
    const cells = shown.map((count, i) => {
        const at = offset + i
        return { week: Math.floor(at / 7), row: at % 7, count, level: heatLevel(count, top), date: new Date(end - (shown.length - 1 - i) * DAY_MS).toISOString().slice(0, 10) }
    })
    // A month is named over the first full week it starts in, with room before the next name.
    const months = []
    for (const cell of cells) {
        const day = Number(cell.date.slice(8))
        if (cell.row !== 0 || day > 7) continue
        const last = months[months.length - 1]
        if (!last || cell.week - last.week >= 3) months.push({ week: cell.week, label: MONTHS[Number(cell.date.slice(5, 7)) - 1] })
    }
    return { cells, months: months.filter((m) => m.week <= WEEKS - 2) }
}

/** "2026-11-14" → "Nov 14, 2026", as the Journey writes dates. */
export const dayLabel = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8))}, ${iso.slice(0, 4)}`
export const contributions = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'contribution' : 'contributions'}`
