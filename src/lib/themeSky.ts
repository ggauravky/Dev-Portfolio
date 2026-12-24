// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The picture drawn over a theme change. Both directions are one story and its
// mirror image: the old light leaves the button and sets ahead of the edge, and
// the new one rises behind it and lands in the button.
//
// One canvas, made for the change and removed after it. Everything soft is
// painted once into a small sprite; a frame only moves sprites and lines.

import { ICON } from './themeIcon'
import type { Theme } from './theme'
import { TAU, clamp, curve, edgeProgress, edgeX, lerp, presence, riseProgress, risePath, smooth } from './themeMotion'
import type { Point } from './themeMotion'

const FRAMES = 60
const MAX_PIXELS = 4.2e6
const RING_MS = 520

/** The same scatter every time: no frame depends on chance. */
const scatter = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return v - Math.floor(v)
}

// --- sprites ------------------------------------------------------------------

type Paint = (c: CanvasRenderingContext2D) => void

function sprite(size: number, paint: Paint): HTMLCanvasElement {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.max(2, Math.ceil(size))
    const c = canvas.getContext('2d')
    if (!c) throw new Error('No canvas')
    c.scale(canvas.width / 2, canvas.width / 2)
    c.translate(1, 1) // sprites are painted from -1 to 1
    paint(c)
    return canvas
}

function radial(c: CanvasRenderingContext2D, r: number, stops: [number, string][], x = 0, y = 0) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    for (const [at, color] of stops) g.addColorStop(at, color)
    return g
}

const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
}

const halo = (color: string, strength: number): Paint => (c) => {
    c.fillStyle = radial(c, 1, [
        [0, `rgba(${color},${strength})`], [0.24, `rgba(${color},${strength * 0.62})`],
        [0.55, `rgba(${color},${strength * 0.16})`], [1, `rgba(${color},0)`],
    ])
    c.fillRect(-1, -1, 2, 2)
}

const sunBody: Paint = (c) => {
    c.fillStyle = radial(c, 1.25, [[0, '#FFF6DC'], [0.45, '#FFDC84'], [0.8, '#FBB03F'], [1, '#EE9226']], -0.18, -0.2)
    disc(c, 0, 0, 0.97)
    c.fill()
}

/** Long and short rays that fade as they leave the sun. */
const sunRays: Paint = (c) => {
    c.fillStyle = radial(c, 1, [[0.3, 'rgba(255,190,88,.75)'], [0.62, 'rgba(255,178,72,.26)'], [1, 'rgba(255,170,60,0)']])
    for (let i = 0; i < 16; i++) {
        const long = i % 2 === 0
        c.beginPath()
        c.moveTo(0.36, -(long ? 0.036 : 0.024))
        c.lineTo(long ? 1 : 0.74, 0)
        c.lineTo(0.36, long ? 0.036 : 0.024)
        c.fill()
        c.rotate(TAU / 16)
    }
}

/** The crescent of the icon, with craters and a faint dark side. */
const moonBody: Paint = (c) => {
    c.fillStyle = 'rgba(150,164,214,.2)'
    disc(c, 0, 0, 0.96)
    c.fill()
    const lit = sprite(256, (m) => {
        m.fillStyle = radial(m, 1.9, [[0, '#FFFFFF'], [0.5, '#E3E8FA'], [1, '#A9B4DE']], -0.45, 0.45)
        disc(m, 0, 0, 0.97)
        m.fill()
        for (const [x, y, r] of [[-0.52, 0.02, 0.15], [-0.2, 0.55, 0.19], [-0.66, 0.38, 0.09], [0.3, 0.68, 0.1], [-0.42, -0.42, 0.08], [0.02, 0.24, 0.07]]) {
            m.fillStyle = 'rgba(126,140,192,.42)'
            disc(m, x, y, r)
            m.fill()
            m.fillStyle = 'rgba(214,221,246,.75)'
            disc(m, x + r * 0.22, y - r * 0.22, r * 0.74)
            m.fill()
        }
        m.globalCompositeOperation = 'destination-out'
        m.fillStyle = radial(m, 0.76, [[0, '#000'], [0.9, '#000'], [1, 'rgba(0,0,0,0)']], 0.5, -0.5)
        m.fillRect(-1, -1, 2, 2)
    })
    c.drawImage(lit, -1, -1, 2, 2)
}

/** Overlapping puffs on a flat base. */
const cloud = (color: string): Paint => (c) => {
    for (const [x, y, r] of [[-0.56, 0.12, 0.3], [-0.2, -0.06, 0.42], [0.2, 0, 0.38], [0.56, 0.14, 0.28], [0, 0.16, 0.36]]) {
        c.fillStyle = radial(c, r, [[0, `rgba(${color},.62)`], [0.55, `rgba(${color},.34)`], [1, `rgba(${color},0)`]], x, y)
        disc(c, x, y, r)
        c.fill()
    }
    c.globalCompositeOperation = 'destination-out'
    const base = c.createLinearGradient(0, 0.1, 0, 0.42)
    base.addColorStop(0, 'rgba(0,0,0,0)')
    base.addColorStop(1, '#000')
    c.fillStyle = base
    c.fillRect(-1, 0.1, 2, 0.9)
}

// --- the scene ------------------------------------------------------------------

const DAY = { glow: '255,176,82', line: '#FFC873', speck: '#F5A83A', cloud: '244,176,108', hills: ['238,160,84', '214,120,58'] }
const NIGHT = { glow: '142,156,240', line: '#C3CCFF', speck: '#E4E9FF', cloud: '134,148,206', hills: ['112,126,206', '78,90,170'] }

export function createScene(next: Theme, button: HTMLElement | null) {
    const day = next === 'light'
    const tone = day ? DAY : NIGHT
    const w = document.documentElement.clientWidth
    const h = window.innerHeight
    const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h))))
    const small = w < 640

    const canvas = document.createElement('canvas')
    canvas.className = 'theme-sky'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    const context = canvas.getContext('2d')
    if (!context) return undefined
    const c: CanvasRenderingContext2D = context
    c.scale(scale, scale)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.imageSmoothingQuality = 'high'

    /** x in the daytime picture; the night one is its mirror. */
    const mx = (x: number) => (day ? x : w - x)
    const dir = day ? 1 : -1

    // The button, or a point above the page where there is none in view.
    const svg = button?.querySelector('svg')?.getBoundingClientRect()
    const seen = Boolean(svg && svg.width > 0 && svg.bottom > 0 && svg.top < h && svg.right > 0 && svg.left < w)
    const box = seen && svg ? svg : new DOMRect(w * 0.8, -90, 19, 19)
    const unit = box.width / ICON.box
    const cut = box.top + ICON.cut * unit
    const home = (sun: boolean): Point => {
        const shape = sun ? ICON.sun : ICON.moon
        return [box.left + shape.x * unit, box.top + shape.y * unit]
    }
    const moonGlyph = new Path2D(ICON.moon.path)
    const sunGlyph = new Path2D()
    sunGlyph.arc(ICON.sun.x, ICON.sun.y, ICON.sun.r, 0, TAU)
    const inkBefore = button ? getComputedStyle(button).color : 'transparent'
    let inkAfter = ''

    const big = Math.min(27, Math.max(17, w * 0.05))
    const px = big * 2 * scale
    const art = {
        sun: sprite(px, sunBody),
        moon: sprite(px, moonBody),
        rays: sprite(px * 2.3, sunRays),
        sunHalo: sprite(128, halo('255,184,84', 0.62)),
        moonHalo: sprite(128, halo('166,180,255', 0.5)),
        cloud: sprite(small ? 160 : 256, cloud(tone.cloud)),
        speck: sprite(24, halo(day ? '247,164,48' : '226,232,255', 1)),
        fly: sprite(32, halo('255,226,150', 1)),
    }
    const stamp = (image: HTMLCanvasElement, x: number, y: number, r: number, alpha: number, ry = r) => {
        if (alpha <= 0.004) return
        c.globalAlpha = Math.min(1, alpha)
        c.drawImage(image, x - r, y - ry, r * 2, ry * 2)
    }

    // Two ranges. Each is one long outline that slides, the near one faster.
    const hills = [{ base: 74, swell: 30, alpha: 0.2, drift: 26, seed: 1 }, { base: 34, swell: 20, alpha: 0.3, drift: 64, seed: 4.2 }]
        .map((hill, i) => {
            const size = small ? 0.74 : 1
            const top = (hill.base + hill.swell) * size
            const fill = c.createLinearGradient(0, -top, 0, 0)
            fill.addColorStop(0, `rgba(${tone.hills[i]},${hill.alpha})`)
            fill.addColorStop(1, `rgba(${tone.hills[i]},${hill.alpha * 0.45})`)
            const ridge = new Path2D()
            const from = -90
            const to = w + 90
            for (let x = from; x <= to + 14; x += 14) {
                const y = -size * (hill.base + hill.swell * (Math.sin(x * 0.0092 + hill.seed) * 0.62 + Math.sin(x * 0.023 + hill.seed * 2.3) * 0.38))
                if (x === from) ridge.moveTo(x, y)
                else ridge.lineTo(x, y)
            }
            const shape = new Path2D(ridge)
            shape.lineTo(to + 14, 60)
            shape.lineTo(from, 60)
            return { ...hill, top, fill, ridge, shape }
        })

    const many = Math.min(1, (w * h) / 900000)
    const count = (n: number) => Math.round(n * lerp(0.45, 1, many))
    const dust = Array.from({ length: count(46) }, (_, i) => ({ y: scatter(i) * h, off: scatter(i + 50) ** 2 * 70 - 8, r: scatter(i + 90) * 1.8 + 1.1, a: scatter(i + 20) * 0.6 + 0.3, t: scatter(i + 7) * TAU }))
    const points = Array.from({ length: count(day ? 34 : 64) }, (_, i) => ({ x: scatter(i + 300) * w, y: scatter(i + 430) ** 1.2 * h * 0.86, r: scatter(i + 530) * 1.5 + 1, t: scatter(i + 610) * TAU, cross: i % 8 === 0 }))
    const flies = Array.from({ length: day ? 0 : count(16) }, (_, i) => ({ x: scatter(i + 700) * w, y: h - 24 - scatter(i + 730) * 100, t: scatter(i + 760) * TAU }))
    const clouds = Array.from({ length: small ? 3 : 4 }, (_, i) => {
        const near = i % 2
        return { x: 0.06 + i * (small ? 0.3 : 0.25), y: h * (0.15 + scatter(i + 60) * 0.42), r: (small ? 46 : 74) * (near ? 1.25 : 0.8), a: near ? 0.42 : 0.28, drift: near ? 90 : 46 }
    })

    function hillsAt(i: number, k: number, live: number) {
        const hill = hills[i]
        const rise = smooth(0.04 + i * 0.03, 0.34 + i * 0.03, k) * (1 - smooth(0.68 + i * 0.03, 0.96, k))
        if (rise <= 0) return
        c.save()
        // Rises out of the bottom edge and sinks back into it.
        c.translate(day ? 0 : w, h + (1 - rise) * hill.top)
        c.scale(dir, 1)
        c.translate((k - 0.5) * hill.drift, 0)
        c.globalAlpha = clamp(rise * 1.4)
        c.fillStyle = hill.fill
        c.fill(hill.shape)
        c.globalAlpha = live * (0.3 + i * 0.14)
        c.strokeStyle = tone.line
        c.lineWidth = 1
        c.stroke(hill.ridge)
        c.restore()
    }

    /** The sun or moon. `glyph` is how much of it is the plain icon. */
    function light(sun: boolean, [x, y]: Point, r: number, glyph: number, k: number, ink: string) {
        const [hx, hy] = home(sun)
        const pulse = 1 + Math.sin(k * 22) * 0.035
        const shine = (1 - glyph) * smooth(3, 9, r)
        stamp(sun ? art.sunHalo : art.moonHalo, x, y, r * (sun ? 4.4 : 3.8) * pulse, shine)
        if (sun && shine > 0) {
            c.save()
            c.translate(x, y)
            c.rotate(k * 1.5)
            stamp(art.rays, 0, 0, r * 2.5 * pulse, shine * 0.9)
            c.restore()
        }
        c.save()
        if (seen && y < hy + 1 && Math.hypot(x - hx, y - hy) < 12) {
            // Behind the horizon of the icon, as in the SVG.
            c.beginPath()
            c.rect(0, 0, w, cut)
            c.rect(0, cut, box.left, h)
            c.rect(box.right, cut, w, h)
            c.clip()
        }
        // A sprite shrunk to a few pixels loses its shape: near the button the
        // light is drawn as the icon's own outline, filled.
        const plain = 1 - smooth(6, 10, r)
        stamp(sun ? art.sun : art.moon, x, y, r, (1 - glyph) * (1 - plain))
        if (plain > 0) {
            const zoom = r / ((sun ? ICON.sun.r : ICON.moon.r) * unit)
            const shape = sun ? ICON.sun : ICON.moon
            c.translate(x, y)
            c.scale(unit * zoom, unit * zoom)
            c.translate(-shape.x, -shape.y)
            const outline = sun ? sunGlyph : moonGlyph
            c.lineWidth = ICON.stroke / zoom
            c.globalAlpha = plain * (1 - glyph)
            c.fillStyle = c.strokeStyle = sun ? '#FBB843' : '#DDE3F8'
            c.fill(outline)
            c.stroke(outline)
            c.globalAlpha = glyph
            c.strokeStyle = ink
            c.stroke(outline)
        }
        c.restore()
    }

    /** A comet's tail: one tapering shape in thin layers. */
    function trail(at: (v: number) => Point, v: number, r: number, alpha: number) {
        if (alpha <= 0.01) return
        const spine = Array.from({ length: 15 }, (_, i) => at(Math.max(0, v - i * 0.016)))
        c.fillStyle = `rgb(${tone.glow})`
        // Each layer is shorter than the one under it, so the tail fades out.
        for (let length = 14; length >= 4; length--) {
            c.globalAlpha = alpha * 0.05
            c.beginPath()
            for (let side = 1; side >= -1; side -= 2) {
                for (let n = 0; n <= length; n++) {
                    const i = side === 1 ? n : length - n
                    const [x, y] = spine[i]
                    const [nx, ny] = spine[Math.min(i + 1, 14)]
                    const [px, py] = spine[Math.max(i - 1, 0)]
                    const long = Math.hypot(nx - px, ny - py) || 1
                    const wide = (side * r * 0.62 * (1 - i / length)) / long
                    c.lineTo(x - (ny - py) * wide, y + (nx - px) * wide)
                }
            }
            c.fill()
        }
    }

    // --- the two paths

    const setHome = home(!day)
    const setEnd: Point = [mx(w * 0.94), h + big * 4]
    const setTurn: Point = [lerp(setHome[0], setEnd[0], 0.7), setHome[1] - 44]
    const riseHome = home(day)
    const riseAt = risePath(day, w, h, riseHome, big)
    const setSize = (day ? ICON.moon.r : ICON.sun.r) * unit
    const riseSize = (day ? ICON.sun.r : ICON.moon.r) * unit

    function draw(k: number) {
        c.clearRect(0, 0, w, h)
        const e = edgeProgress(k)
        const live = presence(k)
        const at = (y: number) => edgeX(y, e, day, w, h)
        /** 0 ahead of the edge, 1 well behind it. */
        const behind = (x: number, y: number) => smooth(0, 90, (at(y) - x) * dir)

        for (const it of clouds) {
            const x = mx(w * it.x + (k - 0.5) * it.drift)
            stamp(art.cloud, x, it.y, it.r, live * it.a * behind(x, it.y))
        }

        // Stars by night, glints of sun by day: only where the new sky is.
        c.fillStyle = tone.speck
        for (const p of points) {
            const alpha = live * behind(p.x, p.y) * (0.35 + 0.65 * Math.abs(Math.sin(k * 7 + p.t))) * (day ? 0.55 : 0.95)
            stamp(art.speck, p.x, p.y, p.r * 1.9, alpha)
            if (p.cross && alpha > 0.01) {
                c.globalAlpha = alpha * 0.7
                c.fillRect(p.x - p.r * 3.4, p.y - 0.4, p.r * 6.8, 0.8)
                c.fillRect(p.x - 0.4, p.y - p.r * 3.4, 0.8, p.r * 6.8)
            }
        }

        hillsAt(0, k, live)

        // The old light: a small breath up, then away and down behind the hills.
        const leave = clamp((k - 0.04) / 0.45)
        if (leave < 1) {
            const v = leave ** 1.8
            const [x, y] = curve(setHome, setTurn, setEnd, v)
            light(!day, [x, y], lerp(setSize, big, smooth(0, 0.6, v)), 1 - smooth(0.02, 0.12, k), k, inkBefore)
        }

        // The new one: up from behind the near hills, over, and into the button.
        const v = riseProgress(k)
        if (v > 0) {
            const [x, y] = riseAt(v)
            const r = lerp(big, riseSize, smooth(0.1, 1, v) ** 1.25)
            trail(riseAt, v, r, smooth(0.05, 0.2, v) * (1 - smooth(0.86, 0.99, v)))
            const glyph = smooth(0.92, 0.99, k)
            if (glyph > 0 && button) inkAfter = getComputedStyle(button).color
            light(day, [x, y], r, glyph, k, inkAfter)
        }

        hillsAt(1, k, live)

        // Light along the edge: wide and faint, then a fine bright line.
        const shine = smooth(0.02, 0.14, k) * (1 - smooth(0.8, 0.95, k))
        if (shine > 0) {
            c.beginPath()
            for (let y = -12; y <= h + 12; y += 12) c.lineTo(at(y), y)
            c.strokeStyle = `rgb(${tone.glow})`
            // Many thin layers, so no step shows on the dark side.
            for (let i = 1; i <= 11; i++) {
                c.globalAlpha = (0.02 + 0.1 * (1 - i / 11) ** 2) * shine
                c.lineWidth = 1.6 + 0.37 * i * i
                c.stroke()
            }
            c.strokeStyle = tone.line
            c.globalAlpha = 0.95 * shine
            c.lineWidth = 1.4
            c.stroke()
            for (const d of dust) stamp(art.speck, at(d.y) - d.off * dir, d.y + Math.sin(k * 9 + d.t) * 5, d.r * 1.8, d.a * shine)
        }

        if (day) birds(k, e, live, at)
        else {
            shootingStar(k)
            for (const f of flies) {
                const x = f.x + Math.sin(k * 5 + f.t) * 14
                const y = f.y + Math.cos(k * 7 + f.t) * 8
                stamp(art.fly, x, y, 5, live * behind(x, y) * Math.abs(Math.sin(k * 9 + f.t)))
            }
        }
        c.globalAlpha = 1
    }

    function birds(k: number, e: number, live: number, at: (y: number) => number) {
        if (live <= 0.01) return
        c.strokeStyle = '#8A6A52'
        c.lineWidth = 1.3
        c.globalAlpha = live * 0.75
        c.beginPath()
        for (let i = 0; i < 5; i++) {
            const rank = Math.ceil(i / 2)
            const x = at(h * 0.27) * 0.74 - 60 - rank * 17 - (i % 2) * 5
            const y = h * 0.27 - e * 54 + (i % 2 ? -1 : 1) * rank * 8 + Math.sin(k * 8 + i) * 2
            const flap = Math.sin(k * 34 + i * 1.3) * 3
            c.moveTo(x - 6, y - flap)
            c.quadraticCurveTo(x - 2.5, y - 2.5, x, y)
            c.quadraticCurveTo(x + 2.5, y - 2.5, x + 6, y - flap)
        }
        c.stroke()
    }

    function shootingStar(k: number) {
        const q = clamp((k - 0.5) / 0.24)
        if (q <= 0 || q >= 1) return
        const x = w * (0.82 - q * 0.34)
        const y = h * (0.13 + q * 0.13)
        const alpha = Math.sin(q * Math.PI)
        c.strokeStyle = '#FFFFFF'
        for (let i = 0; i < 10; i++) {
            c.globalAlpha = alpha * (1 - i / 10) ** 2
            c.lineWidth = 1.7 - i * 0.13
            c.beginPath()
            c.moveTo(x + i * 10, y - i * 10 * (h * 0.13) / (w * 0.34))
            c.lineTo(x + (i + 1) * 10, y - (i + 1) * 10 * (h * 0.13) / (w * 0.34))
            c.stroke()
        }
        stamp(art.speck, x, y, 6, alpha)
    }

    /** The clip that shows the new theme behind the edge. `top` is where the page starts in the snapshot. */
    function clipFrames(top: number): string[] {
        const far = mx(-200)
        return Array.from({ length: FRAMES + 1 }, (_, f) => {
            const e = edgeProgress(f / FRAMES)
            const line = Array.from({ length: 41 }, (__, i) => {
                const y = -0.1 * h + (1.2 * h * i) / 40
                return `${edgeX(y, e, day, w, h).toFixed(1)}px ${(y + top).toFixed(1)}px`
            })
            return `polygon(${line.join(',')},${far}px ${(1.1 * h + top).toFixed(1)}px,${far}px ${(-0.1 * h + top).toFixed(1)}px)`
        })
    }

    /** The icon is back in the button; one ring spreads from it. Returns a way to stop early. */
    function land(): () => void {
        const [x, y] = home(day)
        const start = performance.now()
        let frame = 0
        const remove = () => {
            cancelAnimationFrame(frame)
            canvas.remove()
        }
        const step = (now: number) => {
            const k = clamp((now - start) / RING_MS)
            if (k >= 1 || !seen) return remove()
            c.clearRect(x - 60, y - 60, 120, 120)
            c.strokeStyle = `rgb(${tone.glow})`
            c.globalAlpha = (1 - k) ** 1.6 * 0.85
            c.lineWidth = 1.5
            disc(c, x, y, 9 + (1 - (1 - k) ** 3) * 13)
            c.stroke()
            frame = requestAnimationFrame(step)
        }
        c.clearRect(0, 0, w, h)
        step(start)
        return remove
    }

    return { canvas, draw, clipFrames, land }
}
