// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { copyText } from '../../lib/clipboard'
import { COPY } from '../../lib/motion'
import './controls.css'

type CopyButtonProps = {
    value: string
    /** Visible text, usually the value itself. */
    label: string
    copiedLabel?: string
    /** What a screen reader hears, when "Copy" and the label do not read well. */
    name?: string
}

type State = 'rest' | 'copied' | 'failed'

const copyKeys = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘C' : 'Ctrl+C')

export default function CopyButton({ value, label, copiedLabel = 'copied', name = `Copy ${label}` }: CopyButtonProps) {
    const [state, setState] = useState<State>('rest')
    const textRef = useRef<HTMLSpanElement>(null)
    const timer = useRef<number>()

    useEffect(() => () => window.clearTimeout(timer.current), [])

    // Copying was refused: show the value itself, selected, so the keys work.
    useEffect(() => {
        if (state === 'failed' && textRef.current) window.getSelection()?.selectAllChildren(textRef.current)
    }, [state])

    const copy = async () => {
        const copied = await copyText(value)
        window.clearTimeout(timer.current)
        setState(copied ? 'copied' : 'failed')
        timer.current = window.setTimeout(() => setState('rest'), copied ? COPY.hold : COPY.failHold)
    }

    const Icon = state === 'copied' ? Check : Copy
    return (
        <span className="ds-copy">
            <button type="button" onClick={copy} aria-label={name} data-state={state}>
                <span ref={textRef}>{state === 'failed' ? value : label}</span>
                <Icon aria-hidden="true" />
            </button>
            <span role="status" className="ds-copy__status">
                {state === 'copied' ? copiedLabel : null}
                {state === 'failed' ? `press ${copyKeys()}` : null}
            </span>
        </span>
    )
}
