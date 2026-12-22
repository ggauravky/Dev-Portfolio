// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

// Verify real connectivity by pinging a small known-static asset.
// navigator.onLine alone is unreliable (captive portals, etc.).
async function verifyConnectivity() {
    try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 4000)
        const response = await fetch('/favicon.svg', {
            method: 'HEAD',
            cache: 'no-store',
            signal: controller.signal,
        })
        clearTimeout(timeout)
        return response.ok
    } catch {
        return false
    }
}

const RECHECK_MS = [5000, 15000, 30000, 60000]

/**
 * The internet connection only (D-198). A sleeping API server is not "offline":
 * the part of the page that needs it says so itself.
 */
export default function NetworkStatusBanner() {
    const [state, setState] = useState(() => (typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'hidden'))
    const [dismissed, setDismissed] = useState(false)

    useEffect(() => {
        let timer = 0
        let run = 0 // a newer event makes an older check's answer worthless

        const verify = async (tries) => {
            const mine = run
            const connected = await verifyConnectivity()
            if (mine !== run) return
            if (connected) {
                setDismissed(false)
                setState('online')
                timer = window.setTimeout(() => setState('hidden'), 3500)
            } else if (tries < RECHECK_MS.length) {
                timer = window.setTimeout(() => verify(tries + 1), RECHECK_MS[tries])
            }
        }
        const restart = (next) => () => {
            run += 1
            window.clearTimeout(timer)
            next()
        }
        const onOffline = restart(() => {
            setDismissed(false)
            setState('offline')
        })
        const onOnline = restart(() => void verify(0))

        window.addEventListener('online', onOnline)
        window.addEventListener('offline', onOffline)
        return () => {
            run += 1
            window.clearTimeout(timer)
            window.removeEventListener('online', onOnline)
            window.removeEventListener('offline', onOffline)
        }
    }, [])

    const shown = state !== 'hidden' && !dismissed
    return (
        <>
            {shown ? (
                <aside className="net-banner" aria-label="Network connection">
                    <p className="net-banner__text">
                        <strong>{state === 'online' ? 'Back online' : 'You’re offline'}</strong>
                        <span>
                            {state === 'online'
                                ? 'Your connection is restored.'
                                : 'You can keep reading. Forms, sign-in and chat need a connection.'}
                        </span>
                    </p>
                    <button
                        type="button"
                        onClick={() => setDismissed(true)}
                        className="net-banner__close"
                        aria-label="Dismiss notification"
                    >
                        <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </aside>
            ) : null}
            {/* Always mounted: a live region added with its text is often not read. */}
            <p className="sr-only" role="status">
                {state === 'offline' ? 'You’re offline. You can keep reading.' : state === 'online' ? 'Back online.' : ''}
            </p>
        </>
    )
}
