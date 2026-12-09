// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Recruiter view icon (D-158). Same shapes and attributes as rvIconHtml in
// src/lib/recruiterIcons.js, which the static shell uses.

import { createElement } from 'react'
import PropTypes from 'prop-types'
import { RV_ICONS } from '../../lib/recruiterIcons'

const CAMEL = { 'stroke-width': 'strokeWidth' }

function RvIcon({ name, size = 16, className = 'rv-icon' }) {
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {RV_ICONS[name].map(([tag, attrs], i) => createElement(tag, {
                key: i,
                ...Object.fromEntries(Object.entries(attrs).map(([k, v]) => [CAMEL[k] || k, v])),
            }))}
        </svg>
    )
}

RvIcon.propTypes = {
    name: PropTypes.oneOf(Object.keys(RV_ICONS)).isRequired,
    size: PropTypes.number,
    className: PropTypes.string,
}

export default RvIcon
