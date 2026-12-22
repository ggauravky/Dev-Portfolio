// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The evening behind /login (D-197): a Lucknow skyline in two flat, dark layers
// and three paper kites on their strings. It joins the words and the card into
// one place. Layers shift a little with the pointer (--px). All decoration.

import { useEffect, useRef } from 'react'
import { createSpring2D, useFinePointer, useReducedMotion } from '../../lib/motion'

const BASE = 320 // ground line of the 1600-wide drawing

const block = (x, w, h) => `M${x - w / 2} ${BASE}V${BASE - h}H${x + w / 2}V${BASE}Z`
/** An onion dome with a spike, standing on height `on`. */
const dome = (x, on, w, h) => {
    const y = BASE - on
    return `M${x - w * 0.42} ${y}C${x - w * 0.72} ${y - h * 0.42} ${x - w * 0.2} ${y - h * 0.72} ${x} ${y - h}`
        + `C${x + w * 0.2} ${y - h * 0.72} ${x + w * 0.72} ${y - h * 0.42} ${x + w * 0.42} ${y}Z`
        + `M${x - 1} ${y - h + 4}V${y - h * 1.28}H${x + 1}V${y - h + 4}Z`
}
const minaret = (x, h, w = 16) =>
    `${block(x, w, h)}${[0.45, 0.72, 1].map((f) => `M${x - w * 0.85} ${BASE - h * f}h${w * 1.7}v7h${-w * 1.7}Z`).join('')}${dome(x, h, w * 1.25, w * 1.7)}`
/** A hall with a dome over the middle and a small one at each end. */
const hall = (x, w, h, d) =>
    `${block(x, w, h)}${dome(x, h, d, d * 0.95)}${dome(x - w * 0.38, h, d * 0.42, d * 0.45)}${dome(x + w * 0.38, h, d * 0.42, d * 0.45)}`
const arch = (x, on, w, h) =>
    `M${x - w / 2} ${BASE - on}v${-h * 0.55}Q${x - w / 2} ${BASE - on - h * 0.85} ${x} ${BASE - on - h}Q${x + w / 2} ${BASE - on - h * 0.85} ${x + w / 2} ${BASE - on - h * 0.55}V${BASE - on}Z`

const FAR = [
    hall(250, 260, 92, 104), minaret(96, 178, 13), minaret(404, 178, 13), block(520, 160, 58), hall(700, 220, 104, 88),
    minaret(836, 206, 13), block(930, 170, 66), hall(1090, 240, 96, 100), minaret(1236, 184, 13), hall(1420, 260, 88, 108), minaret(1572, 190, 13),
].join('')
const NEAR = [
    block(800, 1640, 26), hall(70, 170, 64, 76), minaret(176, 142), block(300, 190, 48), dome(300, 48, 52, 50), minaret(424, 116),
    hall(580, 230, 58, 82), minaret(718, 150), block(840, 200, 44), dome(790, 44, 36, 36), dome(890, 44, 36, 36),
    minaret(966, 128), hall(1110, 210, 60, 78), block(1270, 150, 46), minaret(1364, 156), hall(1500, 210, 66, 88),
].join('')
const WINDOWS = [[70, 14, 34], [40, 12, 22], [100, 12, 22], [276, 12, 22], [324, 12, 22], [580, 14, 32], [540, 12, 20], [620, 12, 20], [820, 12, 20], [862, 12, 20], [1110, 14, 32], [1072, 12, 20], [1250, 12, 20], [1290, 12, 20], [1500, 14, 36], [1462, 12, 22], [1538, 12, 22]]
// Kept clear of the words: along the top, the gap and the right edge.
const STARS = [[8, 5], [19, 9], [29, 4], [40, 8], [55.5, 34], [54.5, 52], [63, 5], [79, 6], [91, 9], [89, 27], [97, 22], [96, 62]]
const KITES = ['sand', 'clay', 'sky']

function LoginScene() {
    const sceneRef = useRef(null)
    const fine = useFinePointer()
    const reduced = useReducedMotion()

    useEffect(() => {
        const scene = sceneRef.current
        if (!scene || !fine || reduced) return undefined
        const spring = createSpring2D((x) => scene.style.setProperty('--px', x.toFixed(2)), { stiffness: 60, damping: 16, mass: 1 })
        const onMove = (event) => spring.set((event.clientX / window.innerWidth - 0.5) * -20, 0)
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => {
            spring.stop()
            window.removeEventListener('pointermove', onMove)
        }
    }, [fine, reduced])

    return (
        <div ref={sceneRef} className="login-scene" aria-hidden="true">
            {STARS.map(([x, y]) => <i key={x} className="login-star" style={{ left: `${x}%`, top: `${y}%` }} />)}
            {KITES.map((tone) => (
                <div key={tone} className={`login-kite login-kite--${tone}`}>
                    <svg viewBox="0 0 120 700">
                        <path className="login-kite__string" d="M60 48C74 190 20 330 50 700S96 1300 70 2000" />
                        <path className="login-kite__paper" d="M60 4 104 46 60 96 16 46Z" />
                        <path className="login-kite__fold" d="M60 4 104 46 60 96Z" />
                        <path className="login-kite__stick" d="M60 4V96M16 46Q60 12 104 46" />
                        <path className="login-kite__paper" d="M60 92 72 112H48Z" />
                    </svg>
                </div>
            ))}
            <svg className="login-skyline" viewBox={`0 0 1600 ${BASE}`} preserveAspectRatio="xMidYMax slice">
                <path className="login-skyline__far" d={FAR} />
                <g className="login-skyline__near">
                    <path d={NEAR} />
                    {WINDOWS.map(([x, w, h]) => <path key={x} className="login-skyline__window" d={arch(x, 26, w, h)} />)}
                </g>
            </svg>
        </div>
    )
}

export default LoginScene
