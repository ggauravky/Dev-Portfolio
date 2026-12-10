// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { Children, forwardRef, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useMagnetic } from '../../hooks/useMagnetic'
import './ui.css'

/** A trailing " →" becomes its own span, so it can lead the text (D-168). */
function splitArrow(children) {
    const parts = Children.toArray(children)
    const last = parts[parts.length - 1]
    if (typeof last !== 'string' || !/\s→$/.test(last)) return children
    return [...parts.slice(0, -1), last.slice(0, -2), ' ', <span key="arrow" className="text-link__arrow" aria-hidden="true">→</span>]
}

/**
 * Text link whose accent underline draws in on hover/focus (and stays for the
 * current page). `to` → router link; `href` → anchor; `external` opens a new tab
 * and adds the ↗ mark, the only icon the system uses for meaning.
 * `magnetic` (D-168, prominent one-line CTAs only): the label leans a few px
 * toward the pointer and springs back; the link's hit box never moves.
 */
const TextLink = forwardRef(function TextLink(
    { to, href, external = false, tone = 'paper', underlined = false, magnetic = false, className = '', children, ...rest },
    ref,
) {
    const linkRef = useRef(null)
    const labelRef = useRef(null)
    useMagnetic(linkRef, { max: 3, strength: 0.15, enabled: magnetic, target: labelRef })
    const setRef = useCallback((node) => {
        linkRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
    }, [ref])

    const classes = [
        'text-link',
        tone === 'muted' ? 'text-link--muted' : '',
        underlined ? 'text-link--underlined' : '',
        magnetic ? 'text-link--magnetic' : '',
        className,
    ].filter(Boolean).join(' ')

    const label = (
        <span ref={labelRef} className="text-link__label">
            {magnetic ? splitArrow(children) : children}
            {external ? <span aria-hidden="true">&nbsp;<span className="text-link__ext">↗</span></span> : null}
        </span>
    )

    if (to) {
        return <Link ref={setRef} to={to} className={classes} {...rest}>{label}</Link>
    }

    return (
        <a
            ref={setRef}
            href={href}
            className={classes}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            {...rest}
        >
            {label}
        </a>
    )
})

TextLink.propTypes = {
    to: PropTypes.string,
    href: PropTypes.string,
    external: PropTypes.bool,
    tone: PropTypes.oneOf(['paper', 'muted']),
    underlined: PropTypes.bool,
    magnetic: PropTypes.bool,
    className: PropTypes.string,
    children: PropTypes.node,
}

export default TextLink
