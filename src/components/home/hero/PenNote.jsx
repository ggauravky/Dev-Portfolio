// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Pen notes (D-179): handwritten margin notes with a drawn arrow, the hero's
// editorial voice. Decorative only: aria-hidden, pointer-events none, never in
// the tab order. They draw once when the hero sets [data-pen] (after fonts and
// idle, with a fail-safe), and `muted` fades them out and back as often as
// needed (D-176 pattern: a standing invitation, never permanently dismissed).
// Device-aware copy (`fine` / `coarse`) switches in CSS by pointer type, so
// there is no JS branch and no flash of the wrong instruction.

import PropTypes from 'prop-types'

/**
 * Hand-drawn strokes, one family: a single swept line plus a two-stroke
 * arrowhead, slightly uneven like a fineliner. Coordinates are drawn at the
 * size they render (1 unit ≈ 1px), so stroke weight stays even.
 */
export const PEN_STROKES = {
    // From a note under the headline, curving up and left into it.
    'up-left': { box: '0 0 68 28', d: ['M65 22C52 27 27 23 8 7', 'M7 15.5 7.6 6.4 16.4 7.4'] },
    // "from thought to code.": a pen that loops once on its way up into the word.
    'loop-up': { box: '0 0 76 34', d: ['M73 27C61 32 47 30 43 22C40.5 15.5 48 12.5 51 18C54 24.5 41 28.5 27 22.5C18 18.6 11.5 12.6 7.4 6', 'M5.6 14.2 7 5.2 15.6 7.6'] },
    // "see what I build.": a long reach up and left onto a link above it.
    'reach-up': { box: '0 0 46 30', d: ['M44 25.5C32 29.5 16 25 8.2 6.4', 'M5.4 14 7.8 5 15.8 8.8'] },
    // A short curl back to the thing on its left ("that's me.").
    'curl-left': { box: '0 0 34 20', d: ['M32 15C22 20.5 10 16.5 4.5 5.5', 'M3.6 12.8 4.2 4.8 11.6 6.6'] },
    // After a note, out to the right and swinging back down onto the link
    // below it ("short on time?", D-184).
    'swoop-down': { box: '0 0 34 30', d: ['M2.5 9C14 3 27.5 4.5 29.5 13C31 19.5 26 24.5 19.2 26.6', 'M24.4 21.4 18.6 26.8 25.6 29'] },
    // Dropping down and right onto the map ("hover a world").
    'dip-down': { box: '0 0 42 30', d: ['M2 3.5C17 .5 31 6.5 34.5 23', 'M26.5 18.4 34.6 24 37.8 15'] },
}

export function PenStroke({ variant, className = '' }) {
    const stroke = PEN_STROKES[variant]
    if (!stroke) return null
    return (
        <svg className={`pen-stroke ${className}`.trim()} viewBox={stroke.box} focusable="false" aria-hidden="true">
            {stroke.d.map((d) => <path key={d} d={d} pathLength="1" />)}
        </svg>
    )
}

PenStroke.propTypes = {
    variant: PropTypes.oneOf(Object.keys(PEN_STROKES)).isRequired,
    className: PropTypes.string,
}

function PenNote({ variant, children, fine, coarse, arrowAfter = false, muted = false, delay = 0, className = '' }) {
    const text = fine || coarse
        ? (
            <>
                <span className="pen-copy--fine">{fine}</span>
                <span className="pen-copy--coarse">{coarse}</span>
            </>
        )
        : children
    const arrow = <PenStroke variant={variant} />
    return (
        <span
            className={`pen-note pen-note--${variant} ${className}`.trim()}
            aria-hidden="true"
            data-muted={muted ? '' : undefined}
            style={{ '--pen-delay': `${delay}ms` }}
        >
            {arrowAfter ? null : arrow}
            <span className="pen-note__text">{text}</span>
            {arrowAfter ? arrow : null}
        </span>
    )
}

PenNote.propTypes = {
    variant: PropTypes.oneOf(Object.keys(PEN_STROKES)).isRequired,
    children: PropTypes.node,
    fine: PropTypes.node,
    coarse: PropTypes.node,
    arrowAfter: PropTypes.bool,
    muted: PropTypes.bool,
    delay: PropTypes.number,
    className: PropTypes.string,
}

/** The organic underline under "compiled.": one long stroke and a short return. */
export function PenUnderline({ className = '' }) {
    return (
        <svg className={`pen-underline ${className}`.trim()} viewBox="0 0 216 16" preserveAspectRatio="none" focusable="false" aria-hidden="true">
            <path d="M3 10.5C42 5 94 4 150 6.6C178 7.9 197 9.6 212 7.4" pathLength="1" />
            <path d="M156 12.6C172 11.4 189 11.8 204 13.4" pathLength="1" />
        </svg>
    )
}

PenUnderline.propTypes = { className: PropTypes.string }

export default PenNote
