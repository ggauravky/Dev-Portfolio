// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The public email as a mailto link plus a copy button (D-180, D-181: the
// only one on the site; hero, Home, footer, Contact and recruiter use it). The address
// always comes from siteStatus.email. The button never changes size: its
// states ("Copy", "Copied", "Select it") are stacked in one grid cell, so
// nothing shifts. A failed copy (permission denied, insecure context, no
// Clipboard API) falls back to execCommand, and if that fails too, the address
// is selected so Ctrl/⌘+C works, and the button says so. aria-live announces
// the result once.

import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Check, Copy } from 'lucide-react'
import { siteStatus } from '../../data/siteStatus'

const RESET_MS = 2200

function legacyCopy(text) {
    try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
    } catch {
        return false
    }
}

const FACES = [
    ['idle', 'Copy', Copy],
    ['copied', 'Copied', Check],
    ['failed', 'Select it', null],
]

/**
 * The public email with a copy button. Layout and alignment: ui.css (D-181).
 * `linkClassName` / `buttonClassName` replace the default link and button
 * looks for a page with its own controls (the recruiter view); structure,
 * alignment, faces and behaviour stay shared.
 */
function CopyEmail({ email = siteStatus.email, className = '', linkClassName = '', labelClassName = '', buttonClassName = '', label = 'Copy' }) {
    const [state, setState] = useState('idle')
    const timer = useRef(0)
    const textRef = useRef(null)
    const at = email.indexOf('@')

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const settle = (next) => {
        setState(next)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState('idle'), next === 'failed' ? RESET_MS * 2 : RESET_MS)
    }

    const copy = async () => {
        let ok = false
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(email)
                ok = true
            }
        } catch {
            ok = false
        }
        if (!ok) ok = legacyCopy(email)
        if (!ok && textRef.current) {
            const range = document.createRange()
            range.selectNodeContents(textRef.current)
            const selection = window.getSelection()
            selection?.removeAllRanges()
            selection?.addRange(range)
        }
        settle(ok ? 'copied' : 'failed')
    }

    return (
        <span className={`copy-email ${className}`.trim()} data-state={state}>
            <a href={`mailto:${email}`} className={`copy-email__link ${linkClassName || 'copy-email__link--default'}`} translate="no">
                <span ref={textRef} className={labelClassName || undefined}>{at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email}</span>
            </a>
            <button
                type="button"
                className={`copy-email__btn ${buttonClassName || 'copy-email__btn--default'}`}
                onClick={copy}
                data-cursor="Copy"
                aria-label={`Copy email address ${email}`}
            >
                {FACES.map(([key, text, Icon]) => (
                    <span key={key} className={`copy-email__face copy-email__face--${key}`} data-show={state === key ? '' : undefined} aria-hidden="true">
                        {Icon ? <Icon size={14} strokeWidth={1.5} /> : null}
                        {key === 'idle' ? label : text}
                    </span>
                ))}
            </button>
            <span className="sr-only" role="status" aria-live="polite">
                {state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Copy failed. The address is selected; press Control or Command C.' : ''}
            </span>
        </span>
    )
}

CopyEmail.propTypes = {
    email: PropTypes.string,
    className: PropTypes.string,
    linkClassName: PropTypes.string,
    labelClassName: PropTypes.string,
    buttonClassName: PropTypes.string,
    label: PropTypes.string,
}

export default CopyEmail
