// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// A genuine live-status dot (D-148): the caller's own dot class keeps its
// size and colour; .live-dot adds the slow opacity breath, which pauses
// offscreen and in hidden tabs (src/lib/ambient.js) and is off under reduced
// motion. Only render it for a status that is actually live.

import { useRef } from 'react'
import PropTypes from 'prop-types'
import { useAmbient } from '../../lib/ambient'

function LiveDot({ className = '' }) {
    const ref = useRef(null)
    useAmbient(ref)
    return <span ref={ref} className={`live-dot ${className}`.trim()} aria-hidden="true" />
}

LiveDot.propTypes = { className: PropTypes.string }

export default LiveDot
