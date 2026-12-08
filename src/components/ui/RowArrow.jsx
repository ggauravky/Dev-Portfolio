// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The travelling arrow (D-148): two copies in a clipped slot. When the link or
// row around it is hovered or keyboard-focused, the first leaves in the
// arrow's direction while the second arrives from the opposite side, so it
// reads as "go" rather than a nudge. `dir`: 'e' (rows), 'ne' (external, the
// Resume link), 'n' (back to top). Decorative: the text carries the meaning.
// `sendArrow(el)` plays the same trip once, on click (WAAPI, nothing left behind).

import { forwardRef } from 'react'
import PropTypes from 'prop-types'
import { DURATION, EASE_CSS, prefersReducedMotion } from '../../lib/motion'

const TRIP = {
    e: [12, 0],
    ne: [8, -8],
    n: [0, -12],
}

/** Play the arrow's trip once: out in its direction, back in from behind. */
export function sendArrow(el, dir = 'e') {
    if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return null
    const [x, y] = TRIP[dir] || TRIP.e
    return el.animate([
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: `translate3d(${x}px, ${y}px, 0)`, opacity: 0, offset: 0.42 },
        { transform: `translate3d(${-x}px, ${-y}px, 0)`, opacity: 0, offset: 0.43 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
    ], { duration: DURATION.slow, easing: EASE_CSS })
}

const RowArrow = forwardRef(function RowArrow({ className = '', glyph = '→', dir = 'e' }, ref) {
    return (
        <span ref={ref} className={`row-arrow row-arrow--${dir} ${className}`.trim()} aria-hidden="true">
            <span className="row-arrow__a">{glyph}</span>
            <span className="row-arrow__b">{glyph}</span>
        </span>
    )
})

RowArrow.propTypes = {
    className: PropTypes.string,
    glyph: PropTypes.node,
    dir: PropTypes.oneOf(['e', 'ne', 'n']),
}

export default RowArrow
