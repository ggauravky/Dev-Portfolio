// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The phone menu's motion (D-246): a cloth on a spring, and the thread that sews
// the page names onto it. PhoneMenu.tsx draws the parts and decides when.
import { STITCH_MOTION, prefersReducedMotion } from '../../lib/motion'
import { clamp, createCursor, createLoop, easeInOut, moveSpring } from './thread'
import { sampleRoute, sewnTo } from './threadPath'

const easeSoft = (k: number) => 1 - (1 - k) ** 2.4

export type MenuParts = {
    menu: HTMLElement
    inner: HTMLElement
    hem: SVGPathElement
    thread: SVGPathElement
    cursor: HTMLElement
    button: HTMLElement
    stops: HTMLElement[]
    knots: SVGCircleElement[]
    extra: HTMLElement
    /** Nothing moves any more: the cloth is down, or gone. */
    onStill: (open: boolean) => void
}

export type MenuMotion = ReturnType<typeof createMenuMotion>

export function createMenuMotion({ menu, inner, hem, thread, cursor: cursorEl, button, stops, knots, extra, onStill }: MenuParts) {
    const cursor = createCursor(cursorEl)
    const cloth = { at: 0, speed: 0 }
    let open = false
    let route = sampleRoute({ x: 0, y: 0 }, [])
    let sewn = 0 // 0 to 1 of the thread
    let width = 0
    let height = 0

    // ── The thread ──
    const draw = (seconds: number, before: number) => {
        const distance = sewn * route.length
        thread.setAttribute('stroke-dasharray', sewnTo(distance))
        const near = Math.min(...route.ends.slice(0, stops.length).map((end) => Math.abs(end - distance)))
        cursor.run(route.at(distance), ((sewn - before) * route.length) / (seconds || 1), 0.6 * clamp(1 - near / 18))
        route.ends.forEach((end, i) => {
            if (!stops[i] || distance <= end - route.length * 0.03) return
            stops[i].classList.add('is-in')
            knots[i].classList.add('is-in')
        })
        if (sewn > 0.72) extra.classList.add('is-in')
    }
    const pullTo = { from: 0, to: 0, start: 0, ms: 1, curve: easeInOut, done: () => {} }
    const pulling = createLoop((now, seconds) => {
        const before = sewn
        const k = clamp((now - pullTo.start) / pullTo.ms)
        sewn = pullTo.from + (pullTo.to - pullTo.from) * pullTo.curve(k)
        draw(seconds, before)
        if (k < 1) return true
        if (open && pullTo.to === 1) {
            const end = route.at(route.length)
            cursor.rest(end.x, end.y)
        }
        pullTo.done()
        if (open && !falling.running()) onStill(true)
        return false
    })
    /** Runs the thread from wherever it is now. A newer pull ends an older one. */
    const pull = (to: number, ms: number, wait = 0, curve = easeInOut) => new Promise<void>((resolve) => {
        pulling.stop()
        pullTo.done()
        Object.assign(pullTo, { from: sewn, to, ms, curve, start: performance.now() + wait, done: resolve })
        if (prefersReducedMotion()) {
            pullTo.start = -Infinity
            sewn = to
            draw(0, to)
            if (to === 1) {
                const end = route.at(route.length)
                cursor.rest(end.x, end.y)
            }
            resolve()
        } else pulling.start()
    })

    // ── The cloth ── its middle lags behind the edges, so the hem bows
    const drape = () => {
        const shown = cloth.at > 0.002 || open
        menu.style.visibility = shown ? 'visible' : 'hidden'
        if (open && cloth.at === 1) {
            menu.style.clipPath = 'none'
            return
        }
        const y = cloth.at * (height + 90)
        const sag = 2 * clamp(cloth.speed * 34, -70, 90)
        menu.style.clipPath = `path('M0 0H${width}V${y.toFixed(1)}Q${width / 2} ${(y + sag).toFixed(1)} 0 ${y.toFixed(1)}Z')`
        hem.setAttribute('d', `M0 ${(y - 9).toFixed(1)}Q${width / 2} ${(y - 9 + sag).toFixed(1)} ${width} ${(y - 9).toFixed(1)}`)
    }
    const fold = () => {
        pulling.stop()
        pullTo.done()
        cloth.at = 0
        cloth.speed = 0
        sewn = 0
        for (const el of [...stops, ...knots, extra]) el.classList.remove('is-in', 'is-picked')
        drape()
    }
    const falling = createLoop((_, seconds) => {
        moveSpring(cloth, open ? 1 : 0, open ? STITCH_MOTION.fall : STITCH_MOTION.lift, seconds)
        if (!open && cloth.at < 0.05) { // behind the header
            fold()
            onStill(false)
            return false
        }
        if (open && Math.abs(1 - cloth.at) < 0.0015 && Math.abs(cloth.speed) < 0.01) {
            cloth.at = 1
            cloth.speed = 0
            drape()
            if (!pulling.running()) onStill(true)
            return false
        }
        drape()
        return true
    })

    return {
        /** Works out the path. Called when the page is idle and when sizes change, never while it moves. */
        measure() {
            width = menu.clientWidth
            height = menu.clientHeight
            if (!width) return
            const box = inner.getBoundingClientRect()
            const from = button.getBoundingClientRect()
            const x = from.left + from.width / 2 - box.left
            const at = stops.map((stop, i) => ({ x: i % 2 ? 48 : 30, y: stop.offsetTop + stop.offsetHeight / 2 }))
            const first = at[0]
            const last = at[at.length - 1]
            const floor = extra.offsetTop + 14
            const drop = (floor - last.y) * 0.55
            const turn = { x: last.x + 40, y: floor }
            const end = { x: box.width - 62, y: floor }
            route = sampleRoute({ x, y: -8 }, [
                [{ x, y: 34 }, { x: first.x, y: -14 }, first],
                ...at.slice(1).map((to, i): [typeof to, typeof to, typeof to] => {
                    const half = (to.y - at[i].y) / 2
                    return [{ x: at[i].x, y: at[i].y + half }, { x: to.x, y: to.y - half }, to]
                }),
                [{ x: last.x, y: last.y + drop }, { x: last.x - 12, y: floor }, turn],
                [turn, end, end],
            ])
            at.forEach((point, i) => {
                knots[i].setAttribute('cx', String(point.x))
                knots[i].setAttribute('cy', String(point.y))
            })
            thread.setAttribute('d', route.d)
            thread.setAttribute('stroke-dasharray', sewnTo(sewn * route.length))
            if (open && sewn === 1) cursor.rest(end.x, end.y)
            if (open) drape()
        },
        set(next: boolean, instant = false) {
            if (next === open) return
            open = next
            if (!instant) {
                if (open) for (const el of [...stops, ...knots]) el.classList.remove('is-picked')
                void (open ? pull(1, STITCH_MOTION.sew, 60, easeSoft) : pull(0, STITCH_MOTION.unpick))
            }
            if (instant || prefersReducedMotion()) {
                falling.stop()
                if (open) cloth.at = 1
                else fold()
                drape()
                onStill(open)
            } else falling.start()
        },
        /** The chosen name gets its line, and the thread runs back to its knot. */
        async pick(index: number) {
            stops.forEach((stop, i) => stop.classList.toggle('is-picked', i === index))
            stops[index].classList.add('is-in')
            await pull(route.ends[index] / (route.length || 1), STITCH_MOTION.pick)
            if (!open || !stops[index].classList.contains('is-picked')) return
            cursor.tuck()
            knots[index].classList.add('is-picked')
        },
        destroy() {
            falling.stop()
            pulling.stop()
            pullTo.done()
        },
    }
}
