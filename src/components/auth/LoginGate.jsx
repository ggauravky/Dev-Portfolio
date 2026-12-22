// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The gateway above the /login card (D-195, D-196): the site's Lucknow arch as a
// recessed doorway. Three arches step back into the dark, a pair of jali doors
// closes the last one, and a lantern lights them. The lantern carries the state:
// a small flame at rest, turning glass while busy, lit with a tick, or a cross;
// signing in also slides the doors open. The lantern swings with the pointer and
// the layers shift by depth (--lean). All of it is decoration.
//
// Two drawings share the box: the arch stretches when a short screen squeezes the
// gate, the lantern keeps its shape.

import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { ARCH_PATH } from '../../lib/arch'
import { createSpring2D, useFinePointer, useReducedMotion } from '../../lib/motion'

const SHOULDER = 0.46 // where the arch meets its jambs, in ARCH_PATH units
const CROWN = 200 // the same line in this drawing (400 wide)
const CURVE = ARCH_PATH.slice(ARCH_PATH.indexOf('Q'), ARCH_PATH.indexOf(' L1,1'))

/** The arch, shoulder to shoulder, `inset` units inside the 400 × 200 crown. */
const crownPath = (inset) => {
    const curve = CURVE.replace(/([\d.]+),([\d.]+)/g, (_, x, y) =>
        `${(inset + x * (400 - 2 * inset)).toFixed(1)},${(inset + (y / SHOULDER) * (CROWN - inset)).toFixed(1)}`)
    return `M${inset},${CROWN} ${curve} L${400 - inset},${CROWN}`
}
const EDGE = crownPath(0.5)
const BEADS = crownPath(7)
const INNER = crownPath(14)
const MIDDLE = crownPath(30)
const DEEP = crownPath(47)

// Bead strings, hung from the points where two foils meet: [x, top, bottom].
const STRINGS = [[55, 121, 146], [116, 60, 112], [284, 60, 112], [345, 121, 146]]

const BURST_COLOURS = ['--accent', '--paper', '--login-brass']
const BURST = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2
    const reach = 70 + (i % 3) * 32
    return {
        '--x': `${Math.round(Math.cos(angle) * reach)}px`,
        '--y': `${Math.round(Math.sin(angle) * reach)}px`,
        '--c': `rgb(var(${BURST_COLOURS[i % 3]}))`,
    }
})
// A small domed turret behind each shoulder of the arch.
const TURRET = 'M8 200V92H52V200ZM4 84H56V92H4ZM12 84V62H48V84M10 62C0 42 22 34 30 18 38 34 60 42 50 62ZM30 18V6'
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30)

const SWAY = { stiffness: 38, damping: 3, mass: 1 } // a hanging weight: a few soft swings, then still
const MAX_SWAY = 9 // degrees

function LoginGate({ look }) {
    const rootRef = useRef(null)
    const lanternRef = useRef(null)
    const fine = useFinePointer()
    const reduced = useReducedMotion()

    useEffect(() => {
        const card = rootRef.current?.parentElement
        const lantern = lanternRef.current
        if (!card || !lantern || reduced) return undefined

        const spring = createSpring2D((x) => {
            lantern.style.transform = `rotate(${x.toFixed(2)}deg)`
            card.style.setProperty('--lean', (x / MAX_SWAY).toFixed(3))
        }, SWAY)
        spring.jump(MAX_SWAY, 0) // hung a moment ago
        spring.set(0, 0)

        const onMove = (event) => {
            const box = card.getBoundingClientRect()
            const from = (event.clientX - box.left - box.width / 2) / box.width
            spring.set(Math.max(-1, Math.min(1, from)) * -MAX_SWAY, 0)
        }
        const onLeave = () => spring.set(0, 0)
        if (fine) {
            card.addEventListener('pointermove', onMove, { passive: true })
            card.addEventListener('pointerleave', onLeave)
        }
        return () => {
            spring.stop()
            card.removeEventListener('pointermove', onMove)
            card.removeEventListener('pointerleave', onLeave)
        }
    }, [fine, reduced])

    return (
        <div ref={rootRef} className="login-gate" aria-hidden="true">
            <svg className="login-crown" viewBox={`0 0 400 ${CROWN}`} preserveAspectRatio="none">
                <defs>
                    <clipPath id="login-tympanum"><path d={`${INNER} Z`} /></clipPath>
                    <clipPath id="login-deep"><path d={`${DEEP} Z`} /></clipPath>
                    {/* Jali: eight-pointed stars joined at their tips. */}
                    <pattern id="login-jali" x="4" y="4" width="28" height="28" patternUnits="userSpaceOnUse">
                        <path d="M14 3 25 14 14 25 3 14ZM6.2 6.2H21.8V21.8H6.2ZM14 0V3M14 25V28M0 14H3M25 14H28" />
                    </pattern>
                </defs>
                <g className="login-turrets">
                    <path d={TURRET} />
                    <path d={TURRET} transform="matrix(-1 0 0 1 400 0)" />
                </g>
                <path className="login-crown__fill" d={`${EDGE} Z`} />
                <g clipPath="url(#login-tympanum)">
                    <path className="login-depth login-depth--1" d={`${INNER} Z`} />
                    <path className="login-depth login-depth--2" d={`${MIDDLE} Z`} />
                    <g className="login-depth login-depth--3">
                        <path d={`${DEEP} Z`} />
                        <g clipPath="url(#login-deep)">
                            <g className="login-door">
                                <rect x="4" width="196" height="172" fill="url(#login-jali)" />
                                <path d="M199 0V172" />
                            </g>
                            <g className="login-door login-door--right">
                                <rect x="200" width="196" height="172" fill="url(#login-jali)" />
                                <path d="M201 0V172" />
                            </g>
                        </g>
                    </g>
                    <g className="login-light">
                        {[92, 62, 36].map((r) => <circle key={r} cx="200" cy="101" r={r} />)}
                    </g>
                    {STRINGS.map(([x, top, bottom]) => (
                        <g key={x} className="login-string" style={{ transformOrigin: `${x}px ${top}px` }}>
                            <path d={`M${x} ${top}V${bottom}`} />
                            <path d={`M${x} ${bottom + 1}l4 6-4 6-4-6Z`} />
                        </g>
                    ))}
                    <rect className="login-crown__fill" y="172" width="400" height="30" />
                    <path className="login-crown__lintel" d="M0 172H400M0 177H400" />
                </g>
                <path className="login-crown__inner" pathLength="1" d={INNER} />
                <path className="login-crown__beads" d={BEADS} />
                <path className="login-crown__capital" d="M0 189H22M0 194H18M400 189H378M400 194H382" />
                <path className="login-crown__edge" pathLength="1" d={EDGE} />
                <path className="login-crown__run" pathLength="100" d={EDGE} />
            </svg>

            <svg className="login-crown login-crown--front" viewBox={`0 0 400 ${CROWN}`}>
                {/* Finial: a bud on two leaves. */}
                <path className="login-finial" d="M200-20C205-14 206-10 200-5 194-10 195-14 200-20ZM200-5C206-9 212-8 214-3 208-1 203-1 200 0 197-1 192-1 186-3 188-8 194-9 200-5Z" />
                <g ref={lanternRef} className="login-lantern">
                    <path className="login-lantern__line" d="M200 14V50" />
                    <circle className="login-lantern__line" cx="200" cy="53.5" r="3.5" />
                    <g className="login-lantern__rays">
                        {RAYS.map((turn) => <path key={turn} pathLength="1" d="M200 50V38" transform={`rotate(${turn} 200 101)`} />)}
                    </g>
                    <path className="login-lantern__body" d="M184 69 200 57 216 69ZM181 69H219L229 101 211 139H189L171 101ZM189 139H211L200 149ZM200 149V155" />
                    {/* Facets, so the body reads as folded brass. */}
                    <path className="login-lantern__shade" d="M200 57 216 69H200ZM219 69 229 101 211 139 220 101Z" />
                    <path className="login-lantern__line" d="M181 69 180 101 189 139M219 69 220 101 211 139" />
                    <path className="login-lantern__glass" d="M200 77 220 101 200 125 180 101Z" />
                    <path className="login-lantern__flame" d="M200 91C205 98 206 101 206 104A6 6 0 0 1 194 104C194 101 195 98 200 91Z" />
                    <path className="login-lantern__tick" pathLength="1" d="m191 102 6 6 12-13" />
                    <path className="login-lantern__cross" pathLength="1" d="m192.5 93.5 15 15" />
                    <path className="login-lantern__cross login-lantern__cross--second" pathLength="1" d="m207.5 93.5-15 15" />
                </g>
            </svg>
            {look === 'done' ? (
                <span className="login-burst">
                    {BURST.map((style) => <i key={style['--x'] + style['--y']} style={style} />)}
                </span>
            ) : null}
        </div>
    )
}

LoginGate.propTypes = { look: PropTypes.string }

export default LoginGate
