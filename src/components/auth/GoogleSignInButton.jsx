// Google's button and the status under it (D-198, D-242). The slot is always the
// button's size, so nothing moves while it loads. Getting the button ready is
// safe to repeat; a sign-in itself is never sent twice.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import PropTypes from 'prop-types'
import { Check } from 'lucide-react'
import Button from '../controls/Button'
import { useReloadWhenOnline, useSlow } from '../../hooks/useConnection'
import { CONNECTING_AFTER_MS, signInStatus, waitingLabel } from '../../lib/signInCopy'
import { getTheme, subscribeTheme } from '../../lib/theme'
import { fetchGoogleNonce, fetchPublicAuthConfig, resetPublicAuthConfig } from '../../services/auth'
import {
    clearGoogleCredentialHandler,
    initializeGoogleIdentity,
    loadGoogleIdentity,
    renderGoogleSignInButton,
} from '../../services/googleIdentity'
import './GoogleSignInButton.css'

const clampButtonWidth = (width) => Math.max(200, Math.min(400, Math.floor(width || 320)))

const CLOSED_AFTER_MS = 1500 // a credential arrives sooner than this once Google's window closes

const failureKind = (error) => {
    if (globalThis.navigator?.onLine === false) return 'offline'
    return error?.kind || 'other'
}

function GoogleSignInButton({ attemptKey = 0, checking = false, error = '', isAuthenticating, onCancel, onCredential, successMessage = '' }) {
    const stageRef = useRef(null)
    const containerRef = useRef(null)
    const credentialHandlerRef = useRef(onCredential)
    const [buttonWidth, setButtonWidth] = useState(320)
    const [phase, setPhase] = useState('preparing')
    const [waitingFor, setWaitingFor] = useState('server')
    const [failure, setFailure] = useState('')
    const [recovered, setRecovered] = useState(false)
    const [googleApi, setGoogleApi] = useState(null)
    const [retryCount, setRetryCount] = useState(0)
    const [refreshCount, setRefreshCount] = useState(0)
    const refreshedRef = useRef(0)
    const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light')
    const [clicks, setClicks] = useState(0)
    const [cancelled, setCancelled] = useState(false)

    const preparing = phase === 'preparing' || phase === 'connecting'
    const slowPrepare = useSlow(preparing)
    const slowVerify = useSlow(Boolean(isAuthenticating))

    useEffect(() => {
        credentialHandlerRef.current = onCredential
    }, [onCredential])

    useEffect(() => {
        const container = containerRef.current
        if (!container) return undefined

        const updateWidth = () => {
            const { width } = container.getBoundingClientRect()
            if (!width) return
            const nextWidth = clampButtonWidth(width)
            setButtonWidth((current) => (Math.abs(current - nextWidth) >= 2 ? nextWidth : current))
        }

        updateWidth()
        if (!globalThis.ResizeObserver) return undefined

        const observer = new ResizeObserver(updateWidth)
        observer.observe(container)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (checking) return undefined
        let cancelled = false
        let refreshTimer = 0
        let connectingTimer = 0
        const isRetry = retryCount > 0
        // A quiet nonce renewal keeps the working button on screen.
        const isRefresh = refreshedRef.current !== refreshCount
        refreshedRef.current = refreshCount
        const credentialHandler = (response) => credentialHandlerRef.current?.(response)

        const prepareButton = async () => {
            if (!isRefresh) {
                setPhase('preparing')
                connectingTimer = window.setTimeout(() => setPhase('connecting'), CONNECTING_AFTER_MS)
            }

            try {
                // Google's script loads beside our own call, not after it.
                const script = loadGoogleIdentity({ retry: isRetry })
                script.catch(() => undefined)

                setWaitingFor('server')
                const config = await fetchPublicAuthConfig({ forceRefresh: isRetry })
                if (!config.googleAuthEnabled || !config.googleClientId) {
                    throw new Error('Google Sign-In is currently unavailable.')
                }
                if (!cancelled) setWaitingFor('google')
                await script
                if (cancelled) return
                setWaitingFor('server')

                const { api, refreshAt } = await initializeGoogleIdentity({
                    clientId: config.googleClientId,
                    getNonce: fetchGoogleNonce,
                    onCredential: credentialHandler,
                })

                if (cancelled) return
                window.clearTimeout(connectingTimer)
                setGoogleApi(api)
                setPhase('ready')
                // A dialog left open gets a fresh nonce before this one runs out.
                refreshTimer = window.setTimeout(
                    () => setRefreshCount((current) => current + 1),
                    Math.max(1000, refreshAt - Date.now() + 50),
                )
            } catch (prepareError) {
                if (cancelled) return
                window.clearTimeout(connectingTimer)
                setFailure(failureKind(prepareError))
                setPhase('failed')
            }
        }

        void prepareButton()
        return () => {
            cancelled = true
            window.clearTimeout(refreshTimer)
            window.clearTimeout(connectingTimer)
            clearGoogleCredentialHandler(credentialHandler)
        }
        // attemptKey changes after a failed sign-in, whose nonce is used up.
    }, [attemptKey, checking, refreshCount, retryCount])

    const onClick = useCallback(() => {
        setCancelled(false)
        setClicks((current) => current + 1)
    }, [])

    useEffect(() => {
        if (googleApi && phase === 'ready' && containerRef.current) {
            renderGoogleSignInButton({ api: googleApi, container: containerRef.current, width: buttonWidth, theme, onClick })
        }
    }, [attemptKey, buttonWidth, googleApi, onClick, phase, refreshCount, theme])

    // Google doesn't report a closed window. Focus coming back to the page with
    // no credential is the only sign of one.
    useEffect(() => {
        if (!clicks || isAuthenticating) return undefined
        const clickedAt = Date.now()
        let left = false
        let backAt = 0
        const stop = () => { setClicks(0); setCancelled(true) }
        const timer = window.setInterval(() => {
            if (!document.hasFocus()) {
                left = true
                backAt = 0
            } else if (left) {
                backAt ||= Date.now()
                if (Date.now() - backAt >= CLOSED_AFTER_MS) stop()
            }
        }, 300)
        // The browser's own account chooser may not take focus away from the page.
        const onPage = () => { if (Date.now() - clickedAt > CLOSED_AFTER_MS) stop() }
        window.addEventListener('pointerdown', onPage, true)
        window.addEventListener('keydown', onPage, true)
        return () => {
            window.clearInterval(timer)
            window.removeEventListener('pointerdown', onPage, true)
            window.removeEventListener('keydown', onPage, true)
        }
    }, [clicks, isAuthenticating])

    // Google's frame hides while the server answers; keep focus where it was.
    useEffect(() => {
        if (!isAuthenticating) return
        setClicks(0)
        setCancelled(false)
        if (stageRef.current?.contains(document.activeElement)) stageRef.current.focus()
    }, [isAuthenticating])

    // After a visible wait or failure, say that it works again.
    useEffect(() => {
        if (slowPrepare || phase === 'failed') setRecovered(true)
    }, [phase, slowPrepare])

    const retry = () => {
        resetPublicAuthConfig()
        setRetryCount((current) => current + 1)
    }
    useReloadWhenOnline(phase === 'failed', retry)

    const { text, tone } = signInStatus({
        phase, waitingFor, failure, recovered, checking, isAuthenticating, error, successMessage, cancelled,
        slow: isAuthenticating ? slowVerify : slowPrepare,
    })
    const waiting = !successMessage && (preparing || Boolean(isAuthenticating))
    const showGoogle = phase === 'ready' && !successMessage && !isAuthenticating
    const quiet = tone === 'wait' // the slot already says it

    return (
        <div>
            <div ref={stageRef} className="auth-stage" tabIndex={-1}>
                <div
                    ref={containerRef}
                    className={showGoogle ? 'auth-stage__google' : 'auth-stage__google is-off'}
                    aria-hidden={!showGoogle}
                />
                {successMessage ? <span className="auth-stage__box"><Check aria-hidden="true" /> Signed in</span> : null}
                {waiting ? (
                    <span className="auth-stage__box">
                        <span className="auth-stage__spinner ds-spinner" aria-hidden="true" />
                        <span aria-hidden="true">{waitingLabel({ phase, checking, isAuthenticating })}</span>
                        {slowPrepare && onCancel ? (
                            <button type="button" className="auth-stage__cancel" onClick={onCancel}>Not now</button>
                        ) : null}
                    </span>
                ) : null}
                {phase === 'failed' && !successMessage && !isAuthenticating ? (
                    <Button
                        onClick={() => {
                            stageRef.current?.focus() // this button is about to go
                            retry()
                        }}
                    >
                        Try again
                    </Button>
                ) : null}
            </div>

            <div className={quiet ? 'auth-status sr-only' : 'auth-status'} data-tone={tone || undefined}>
                <p role="status">{text && tone !== 'error' ? <span key={text}>{text}</span> : null}</p>
                <p role="alert">{tone === 'error' ? <span key={text}>{text}</span> : null}</p>
            </div>
        </div>
    )
}

GoogleSignInButton.propTypes = {
    attemptKey: PropTypes.number,
    checking: PropTypes.bool,
    error: PropTypes.string,
    isAuthenticating: PropTypes.bool,
    onCancel: PropTypes.func,
    onCredential: PropTypes.func.isRequired,
    successMessage: PropTypes.string,
}

export default GoogleSignInButton
