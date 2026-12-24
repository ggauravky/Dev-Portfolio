// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { siteStatus } from '../../data/siteStatus'
import { copyText } from '../../lib/clipboard'
import { COPY } from '../../lib/motion'
import './copyEmail.css'

interface CopyEmailProps {
    email?: string
    /** Hide the button until the address is hovered or focused (mouse only). */
    reveal?: boolean
    /** Replaces the default link look, for a page with its own links. */
    linkClassName?: string
}

type State = 'idle' | 'copied' | 'failed'

const FACES = [['idle', Copy], ['copied', Check], ['failed', X]] as const
const TIPS = [['copied', 'Copied!'], ['failed', 'Not copied']] as const
const RESULT: Record<State, string> = {
    idle: '',
    copied: 'Email address copied',
    failed: 'Copy failed. The address is selected, so you can copy it yourself.',
}

/** A mail link inside a sentence, with a copy button on the same line. */
export default function CopyEmail({ email = siteStatus.email, reveal = false, linkClassName = 'copy-email__link--default' }: CopyEmailProps) {
    const [state, setState] = useState<State>('idle')
    const timer = useRef<number>()
    const textRef = useRef<HTMLSpanElement>(null)
    const at = email.indexOf('@')

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const copy = async () => {
        const ok = await copyText(email)
        if (!ok && textRef.current) window.getSelection()?.selectAllChildren(textRef.current)
        // One timer, reset by every press, so rapid presses never flicker.
        setState(ok ? 'copied' : 'failed')
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState('idle'), ok ? COPY.hold : COPY.failHold)
    }

    return (
        <span className="copy-email" data-state={state} data-reveal={reveal ? '' : undefined}>
            <a href={`mailto:${email}`} className={`copy-email__link ${linkClassName}`} translate="no">
                <span ref={textRef}>{at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email}</span>
            </a>
            <button type="button" className="copy-email__btn" onClick={copy} aria-label={`Copy email address ${email}`}>
                {FACES.map(([key, Icon]) => (
                    <span key={key} className="copy-email__face" data-show={state === key ? '' : undefined} aria-hidden="true">
                        <Icon size={14} strokeWidth={1.5} />
                    </span>
                ))}
                {TIPS.map(([key, text]) => (
                    <span key={key} className={`copy-email__tip copy-email__tip--${key}`} data-show={state === key ? '' : undefined} aria-hidden="true">{text}</span>
                ))}
            </button>
            <span className="sr-only" role="status" aria-live="polite">{RESULT[state]}</span>
        </span>
    )
}
