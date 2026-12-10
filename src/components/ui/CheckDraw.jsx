// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import PropTypes from 'prop-types'

/**
 * The one success mark (D-168): a check whose stroke draws left to right when
 * `on` (on mount if it mounts on). Same technique as the Recruiter tick
 * (pathLength 1, src/lib/recruiterIcons.js). Under reduced motion it is
 * simply shown. Decorative: the words beside it carry the meaning.
 */
export default function CheckDraw({ on = true, size = 16, className = '' }) {
    return (
        <svg
            className={`check-draw ${on ? 'is-on' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
            viewBox="0 0 16 16"
            width={size}
            height={size}
            aria-hidden="true"
            focusable="false"
        >
            <path d="M3 8.5l3 3 7-7" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

CheckDraw.propTypes = {
    on: PropTypes.bool,
    size: PropTypes.number,
    className: PropTypes.string,
}
