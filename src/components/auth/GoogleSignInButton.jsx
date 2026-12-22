// Google's button and the one status line under it (D-198). Both sit in slots of
// a fixed size, so nothing moves while the state changes. Getting the button
// ready is safe to repeat; a sign-in itself is never sent twice.

import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import Button from '../ui/Button'
import CheckDraw from '../ui/CheckDraw'
import { useReloadWhenOnline, useSlow } from '../../hooks/useConnection'
import { CONNECTING_AFTER_MS, signInStatus } from '../../lib/signInCopy'
import { fetchGoogleNonce, fetchPublicAuthConfig, resetPublicAuthConfig } from '../../services/auth'
import {
    clearGoogleCredentialHandler,
    initializeGoogleIdentity,
    loadGoogleIdentity,
    renderGoogleSignInButton,
} from '../../services/googleIdentity'

const clampButtonWidth = (width) => Math.max(200, Math.min(400, Math.floor(width || 320)))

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

    useEffect(() => {
        if (googleApi && phase === 'ready' && containerRef.current) {
            renderGoogleSignInButton({ api: googleApi, container: containerRef.current, width: buttonWidth })
        }
    }, [attemptKey, buttonWidth, googleApi, phase, refreshCount])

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
        phase, waitingFor, failure, recovered, checking, isAuthenticating, error, successMessage,
        slow: isAuthenticating ? slowVerify : slowPrepare,
    })
    const showGoogle = phase === 'ready' && !successMessage

    return (
        <div>
            <div ref={stageRef} className="auth-stage" tabIndex={-1}>
                <div
                    ref={containerRef}
                    className={`auth-stage__google ${showGoogle ? '' : 'is-off'} ${isAuthenticating ? 'is-busy' : ''}`}
                    aria-hidden={!showGoogle}
                />
                {successMessage ? <span className="auth-stage__box"><CheckDraw on size={18} /> Signed in</span> : null}
                {preparing && !successMessage ? (
                    <span className="auth-stage__box">
                        <span className="auth-stage__spinner" aria-hidden="true" />
                        <span aria-hidden="true">Google sign-in</span>
                        {slowPrepare && onCancel ? (
                            <button type="button" className="auth-stage__cancel" onClick={onCancel}>Not now</button>
                        ) : null}
                    </span>
                ) : null}
                {phase === 'failed' && !successMessage ? (
                    <Button
                        variant="secondary"
                        className="auth-stage__retry"
                        onClick={() => {
                            stageRef.current?.focus() // this button is about to go
                            retry()
                        }}
                    >
                        Try again
                    </Button>
                ) : null}
            </div>

            <div className="auth-status text-small" data-tone={tone || undefined}>
                <p role="status">{tone === 'error' ? '' : <span key={text}>{text}</span>}</p>
                <p role="alert">{tone === 'error' ? <span key={text}>{text}</span> : ''}</p>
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
