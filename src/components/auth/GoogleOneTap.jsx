// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Google One Tap on Home (D-190). Google or the browser draws the prompt; this
// component only decides when to ask for it. Every failure is silent, because
// the Sign in button is always there.

import { useEffect, useRef } from 'react'
import useAuth from '../../hooks/useAuth'
import { warmBackend } from '../../lib/backendWarmup'
import { canPromptOneTap, recordOneTapDismissal } from '../../lib/oneTapPolicy'
import { fetchGoogleNonce, fetchPublicAuthConfig } from '../../services/auth'
import {
    clearGoogleCredentialHandler,
    initializeGoogleIdentity,
    promptGoogleOneTap,
} from '../../services/googleIdentity'

// After load and the first idle moment, so the hero settles before a prompt.
const SETTLE_MS = 2500

let promptedThisPage = false

const isBusy = () =>
    document.hidden || Boolean(document.querySelector('[role="dialog"], dialog[open], [data-passkey-open]')) ||
    /^(input|textarea|select)$/i.test(document.activeElement?.tagName || '')

function GoogleOneTap() {
    const { user, isAuthDialogOpen, isAuthenticating, confirmSignedOut, handleGoogleCredential } = useAuth()
    const eligible = !user && !isAuthDialogOpen && !isAuthenticating
    const authRef = useRef({ confirmSignedOut, handleGoogleCredential })

    useEffect(() => {
        authRef.current = { confirmSignedOut, handleGoogleCredential }
    }, [confirmSignedOut, handleGoogleCredential])

    useEffect(() => {
        if (!eligible || promptedThisPage || !canPromptOneTap()) return undefined

        let cancelled = false
        let timer = 0
        let expiryTimer = 0
        let idleId = 0
        let cancelPrompt = null
        const onCredential = (response) => authRef.current.handleGoogleCredential(response)
        const blocked = () => cancelled || promptedThisPage || !canPromptOneTap()

        const run = async () => {
            try {
                await warmBackend() // shares the visit's one warm-up request (D-173)
                if (blocked()) return
                const config = await fetchPublicAuthConfig()
                if (blocked() || !config.googleOneTapEnabled || !config.googleClientId) return
                if (!(await authRef.current.confirmSignedOut()) || blocked()) return

                const { api, refreshAt } = await initializeGoogleIdentity({
                    clientId: config.googleClientId,
                    getNonce: fetchGoogleNonce,
                    onCredential,
                })
                if (blocked() || isBusy()) {
                    clearGoogleCredentialHandler(onCredential)
                    return
                }

                promptedThisPage = true
                cancelPrompt = promptGoogleOneTap({ api, onDismiss: () => recordOneTapDismissal() })
                // Its nonce is about to run out, so the prompt could no longer succeed.
                expiryTimer = window.setTimeout(() => cancelPrompt(), Math.max(0, refreshAt - Date.now()))
            } catch {
                // Blocked script, unsupported browser, offline or a sleeping backend.
            }
        }

        // A tab opened in the background starts settling when it is first seen.
        const settle = () => {
            if (document.hidden) document.addEventListener('visibilitychange', settle, { once: true })
            else timer = window.setTimeout(run, SETTLE_MS)
        }
        const whenLoaded = () => {
            if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(settle, { timeout: 4000 })
            else settle()
        }
        if (document.readyState === 'complete') whenLoaded()
        else window.addEventListener('load', whenLoaded, { once: true })

        return () => {
            cancelled = true
            window.removeEventListener('load', whenLoaded)
            document.removeEventListener('visibilitychange', settle)
            window.clearTimeout(timer)
            window.clearTimeout(expiryTimer)
            if (idleId) window.cancelIdleCallback?.(idleId)
            cancelPrompt?.()
            clearGoogleCredentialHandler(onCredential)
        }
    }, [eligible])

    return null
}

export default GoogleOneTap
