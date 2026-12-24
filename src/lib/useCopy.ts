// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useCallback, useEffect, useRef, useState } from 'react'
import { copyText } from './clipboard'
import { COPY } from './motion'

type CopyState = 'idle' | 'copied' | 'failed'

/**
 * The state behind every copy action. One timer, restarted by each press, and
 * only the latest press counts, so quick presses never flicker. A failure
 * stays until reset(), because the visitor still has to copy the text.
 * `turn` goes up with every result: a key that replays the one-shot motion.
 */
export function useCopy() {
    const [result, setResult] = useState<{ state: CopyState; turn: number }>({ state: 'idle', turn: 0 })
    const timer = useRef<number>()
    const latest = useRef(0)

    const show = useCallback((state: CopyState) => {
        window.clearTimeout(timer.current)
        setResult(({ turn }) => ({ state, turn: state === 'idle' ? turn : turn + 1 }))
    }, [])

    const copy = useCallback(async (value: string) => {
        latest.current += 1
        const press = latest.current
        const ok = await copyText(value)
        if (press !== latest.current) return
        show(ok ? 'copied' : 'failed')
        if (ok) timer.current = window.setTimeout(() => show('idle'), COPY.hold)
    }, [show])

    const reset = useCallback(() => {
        latest.current += 1
        show('idle')
    }, [show])

    // After unmounting, an unfinished copy has nothing left to update.
    useEffect(() => () => {
        latest.current += 1
        window.clearTimeout(timer.current)
    }, [])

    return { ...result, copy, reset }
}
