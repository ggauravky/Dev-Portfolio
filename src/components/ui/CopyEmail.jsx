// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The public email as a mailto link plus a copy button (D-180). The address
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

function CopyEmail({ email = siteStatus.email, className = '' }) {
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
            <a href={`mailto:${email}`} className="copy-email__link" translate="no">
                <span ref={textRef}>{at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email}</span>
            </a>
            <button type="button" className="copy-email__btn" onClick={copy} aria-label={`Copy email address ${email}`}>
                <span className="copy-email__icon" aria-hidden="true">
                    {state === 'copied' ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.5} />}
                </span>
                <span className="copy-email__states" aria-hidden="true">
                    <span data-show={state === 'idle' ? '' : undefined}>Copy</span>
                    <span data-show={state === 'copied' ? '' : undefined}>Copied</span>
                    <span data-show={state === 'failed' ? '' : undefined}>Select it</span>
                </span>
            </button>
            <span className="sr-only" role="status" aria-live="polite">
                {state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Copy failed. The address is selected; press Control or Command C.' : ''}
            </span>
        </span>
    )
}

CopyEmail.propTypes = { email: PropTypes.string, className: PropTypes.string }

export default CopyEmail
