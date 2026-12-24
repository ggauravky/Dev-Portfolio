// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useState } from 'react'

/** True once the page has settled: for parts that are never in the first paint. */
export default function useIdle() {
    const [idle, setIdle] = useState(false)
    useEffect(() => {
        const settle = () => setIdle(true)
        if (!window.requestIdleCallback) {
            const timer = window.setTimeout(settle, 1000)
            return () => window.clearTimeout(timer)
        }
        const wait = window.requestIdleCallback(settle, { timeout: 2000 })
        return () => window.cancelIdleCallback(wait)
    }, [])
    return idle
}
