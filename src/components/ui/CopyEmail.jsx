// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The public email as a mailto link plus a copy button (D-180, D-181, D-188):
// the only email copy control on the site. The address defaults to
// siteStatus.email. Three variants, one behaviour:
// - labelled: "Copy" in words beside the address (hero, Home's About, footer,
//   Contact, recruiter);
// - icon: a square icon button beside the address, for a row that already has
//   a main action (Home's Contact section);
// - inline: a small icon at the end of an address in running text (legal pages,
//   chat answers). Its place in the line is always kept, so showing it never
//   moves or covers anything; with `reveal` it stays hidden until hover or
//   keyboard focus, except on touch, where it is always there.
// The button never changes size: its states are stacked in one grid cell. When
// copying is refused, the address is selected so it can be copied by hand, and
// the control says so. aria-live announces each result.

import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Copy, X } from 'lucide-react'
import { siteStatus } from '../../data/siteStatus'
import { copyText } from '../../lib/clipboard'
import { COPY } from '../../lib/motion'
import CheckDraw from './CheckDraw'

const FACES = [
    ['idle', null],
    ['copied', 'Copied!'],
    ['failed', 'Not copied'],
]
const ICON_SIZE = { labelled: 14, icon: 16, inline: 14 }

function FaceIcon({ face, size, on }) {
    if (face === 'copied') return <CheckDraw on={on} size={size} />
    const Icon = face === 'failed' ? X : Copy
    return <Icon size={size} strokeWidth={1.5} />
}

FaceIcon.propTypes = { face: PropTypes.string.isRequired, size: PropTypes.number.isRequired, on: PropTypes.bool.isRequired }

/**
 * Layout, alignment and motion: ui.css. `linkClassName` / `buttonClassName`
 * replace the default link and button looks for a page with its own controls;
 * structure, alignment, faces and behaviour stay shared. `label` is the resting
 * text of the labelled variant.
 */
function CopyEmail({ email = siteStatus.email, variant = 'labelled', reveal = false, className = '', linkClassName = '', labelClassName = '', buttonClassName = '', label = 'Copy' }) {
    const [state, setState] = useState('idle')
    const timer = useRef(0)
    const textRef = useRef(null)
    const at = email.indexOf('@')
    const labelled = variant === 'labelled'

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const copy = async () => {
        const ok = await copyText(email)
        if (!ok && textRef.current) {
            const range = document.createRange()
            range.selectNodeContents(textRef.current)
            const selection = window.getSelection()
            selection?.removeAllRanges()
            selection?.addRange(range)
        }
        // One timer, reset by every press, so rapid presses never flicker.
        setState(ok ? 'copied' : 'failed')
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState('idle'), ok ? COPY.hold : COPY.failHold)
    }

    return (
        <span className={`copy-email copy-email--${variant} ${className}`.trim()} data-state={state} data-reveal={reveal ? '' : undefined}>
            <a href={`mailto:${email}`} className={`copy-email__link ${linkClassName || 'copy-email__link--default'}`} translate="no">
                <span ref={textRef} className={labelClassName || undefined}>{at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email}</span>
            </a>
            <button
                type="button"
                className={`copy-email__btn ${buttonClassName || 'copy-email__btn--default'}`}
                onClick={copy}
                data-cursor={variant === 'inline' ? undefined : 'Copy'}
                aria-label={`Copy email address ${email}`}
            >
                {FACES.map(([key, text]) => (
                    <span key={key} className={`copy-email__face copy-email__face--${key}`} data-show={state === key ? '' : undefined} aria-hidden="true">
                        {labelled && key === 'failed' ? null : <FaceIcon face={key} size={ICON_SIZE[variant]} on={state === key} />}
                        {labelled ? text || label : null}
                    </span>
                ))}
                {labelled ? null : FACES.slice(1).map(([key, text]) => (
                    <span key={key} className={`copy-email__tip copy-email__tip--${key}`} data-show={state === key ? '' : undefined} aria-hidden="true">
                        {key === 'failed' ? 'Not copied, address selected' : text}
                    </span>
                ))}
            </button>
            <span className="sr-only" role="status" aria-live="polite">
                {state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Copy failed. The address is selected, so you can copy it yourself.' : ''}
            </span>
        </span>
    )
}

CopyEmail.propTypes = {
    email: PropTypes.string,
    variant: PropTypes.oneOf(['labelled', 'icon', 'inline']),
    reveal: PropTypes.bool,
    className: PropTypes.string,
    linkClassName: PropTypes.string,
    labelClassName: PropTypes.string,
    buttonClassName: PropTypes.string,
    label: PropTypes.string,
}

export default CopyEmail
