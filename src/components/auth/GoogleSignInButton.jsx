import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import Button from '../ui/Button'
import { friendlyAuthError } from './authErrors'
import { fetchGoogleNonce, fetchPublicAuthConfig, resetPublicAuthConfig } from '../../services/auth'
import {
    clearGoogleCredentialHandler,
    initializeGoogleIdentity,
    renderGoogleSignInButton,
} from '../../services/googleIdentity'

const clampButtonWidth = (width) => Math.max(200, Math.min(360, Math.floor(width || 320)))

function GoogleSignInButton({ attemptKey = 0, isAuthenticating, onCredential }) {
    const containerRef = useRef(null)
    const credentialHandlerRef = useRef(onCredential)
    const [buttonWidth, setButtonWidth] = useState(320)
    const [loadState, setLoadState] = useState('loading')
    const [errorMessage, setErrorMessage] = useState('')
    const [retryCount, setRetryCount] = useState(0)
    const [refreshCount, setRefreshCount] = useState(0)

    useEffect(() => {
        credentialHandlerRef.current = onCredential
    }, [onCredential])

    useEffect(() => {
        const container = containerRef.current
        if (!container) return undefined

        const updateWidth = () => {
            const { width } = container.getBoundingClientRect()
            if (!width) return // hidden behind the success message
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
        let cancelled = false
        let refreshTimer = 0
        const isRetry = retryCount > 0
        const credentialHandler = (response) => credentialHandlerRef.current?.(response)

        const prepareButton = async () => {
            setLoadState('loading')
            setErrorMessage('')

            try {
                const config = await fetchPublicAuthConfig({ forceRefresh: isRetry })
                if (!config.googleAuthEnabled || !config.googleClientId) {
                    throw new Error('Google Sign-In is currently unavailable.')
                }

                const { api, refreshAt } = await initializeGoogleIdentity({
                    clientId: config.googleClientId,
                    getNonce: fetchGoogleNonce,
                    onCredential: credentialHandler,
                    retry: isRetry,
                })

                if (cancelled || !containerRef.current) return
                renderGoogleSignInButton({ api, container: containerRef.current, width: buttonWidth })
                setLoadState('ready')
                // A dialog left open gets a fresh nonce before this one runs out.
                refreshTimer = window.setTimeout(
                    () => setRefreshCount((current) => current + 1),
                    Math.max(1000, refreshAt - Date.now() + 50),
                )
            } catch (error) {
                if (cancelled) return
                setLoadState('error')
                setErrorMessage(error?.message || 'Unable to load Google Sign-In.')
            }
        }

        void prepareButton()
        return () => {
            cancelled = true
            window.clearTimeout(refreshTimer)
            clearGoogleCredentialHandler(credentialHandler)
        }
        // attemptKey changes after a failed sign-in, whose nonce is used up.
    }, [attemptKey, buttonWidth, refreshCount, retryCount])

    const retry = () => {
        resetPublicAuthConfig()
        setRetryCount((current) => current + 1)
    }

    return (
        <div>
            <div
                ref={containerRef}
                className={`mx-auto flex min-h-11 w-full max-w-[360px] items-center justify-center overflow-hidden ${isAuthenticating ? 'pointer-events-none opacity-50' : ''}`}
                aria-hidden={loadState !== 'ready'}
            />

            {loadState === 'loading' ? (
                <p className="mt-3 text-center text-small text-muted" role="status">
                    Loading Google Sign-In…
                </p>
            ) : null}

            {loadState === 'error' ? (
                <div className="mt-3 text-center" role="alert">
                    <p className="text-small text-paper">{friendlyAuthError(errorMessage)}</p>
                    <Button variant="secondary" onClick={retry} className="mt-4">
                        Try again
                    </Button>
                </div>
            ) : null}
        </div>
    )
}

GoogleSignInButton.propTypes = {
    attemptKey: PropTypes.number,
    isAuthenticating: PropTypes.bool,
    onCredential: PropTypes.func.isRequired,
}

export default GoogleSignInButton
