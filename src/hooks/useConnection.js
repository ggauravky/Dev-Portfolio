// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { SLOW_AFTER_MS } from '../lib/request'

const subscribe = (fn) => {
    window.addEventListener('online', fn)
    window.addEventListener('offline', fn)
    return () => {
        window.removeEventListener('online', fn)
        window.removeEventListener('offline', fn)
    }
}

/** The browser's own word: false is reliable, true is only a hint. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine !== false, () => true)

/** True once `active` has lasted `ms`, for "this is taking longer" notes. */
export function useSlow(active, ms = SLOW_AFTER_MS) {
    const [slow, setSlow] = useState(false)
    useEffect(() => {
        if (!active) return undefined
        const timer = window.setTimeout(() => setSlow(true), ms)
        return () => {
            window.clearTimeout(timer)
            setSlow(false)
        }
    }, [active, ms])
    return active && slow
}

/**
 * Runs `reload` once the connection returns, while `active`. Only for reads:
 * nothing that sends, pays or signs in may run by itself.
 */
export function useReloadWhenOnline(active, reload) {
    const latest = useRef(reload)
    useEffect(() => { latest.current = reload })
    useEffect(() => {
        if (!active) return undefined
        let timer = 0
        // The first moment after `online` often still has no route.
        const run = () => { timer = window.setTimeout(() => latest.current(), 800) }
        window.addEventListener('online', run)
        return () => {
            window.removeEventListener('online', run)
            window.clearTimeout(timer)
        }
    }, [active])
}
