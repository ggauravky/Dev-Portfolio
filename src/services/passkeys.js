// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Talks to the browser's passkey dialog and to /api/auth/passkeys (D-256).

import { isUnsupportedBrowser } from '../lib/passkeySupport'
import { COLD_START_MS, requestData } from '../lib/request'
import { API_BASE } from './apiBase'
import { fetchPublicAuthConfig } from './auth'

const KEY = 'pf_passkeys'

const send = (method, path, body, options) =>
    requestData(`${API_BASE}/api/auth${path}`, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
        timeoutMs: COLD_START_MS,
        ...options,
    })

export const fetchPasskeyRequest = (options) => send('POST', '/passkeys/login/options', {}, options)
export const verifyPasskeySignIn = (credential, options) => send('POST', '/passkeys/login/verify', { credential }, options)

// My Activity. Every change needs a Google sign-in from the last ten minutes.
export const fetchPasskeys = () => send('GET', '/passkeys')
export const fetchCreationRequest = () => send('POST', '/passkeys/register/options', {})
export const savePasskey = (credential, name) => send('POST', '/passkeys/register/verify', { credential, name })
export const renamePasskey = (id, name) => send('PATCH', `/passkeys/${id}`, { name })
export const removePasskey = (id) => send('DELETE', `/passkeys/${id}`, {})
/** Google vouches again for the person who is signed in. Resolves to { confirmedForSeconds }. */
export const confirmWithGoogle = (credential) => send('POST', '/google/confirm', { credential })

// Loaded before the tap, so opening the dialog waits for nothing.
let library = null
const loadLibrary = () => {
    library ??= import('@simplewebauthn/browser').catch((error) => {
        library = null
        throw error
    })
    return library
}

/** False in in-app browsers and on devices that can't use a passkey. */
export async function canUsePasskeys() {
    if (isUnsupportedBrowser()) return false
    try {
        const { browserSupportsPasskeys } = await loadLibrary()
        return await browserSupportsPasskeys()
    } catch {
        return false
    }
}

// The last answer, so the button doesn't wait for a sleeping server next time.
export const passkeysWereOn = () => {
    try {
        return localStorage.getItem(KEY) === '1'
    } catch {
        return false
    }
}

/** Does the server offer passkeys? Without an answer, the last one counts. */
export async function passkeysAreOn() {
    let on
    try {
        on = (await fetchPublicAuthConfig()).passkeysEnabled === true
    } catch {
        return passkeysWereOn()
    }
    try {
        if (on) localStorage.setItem(KEY, '1')
        else localStorage.removeItem(KEY)
    } catch {
        // Storage blocked: the button just waits for the server next time.
    }
    return on
}

// <html data-passkey-open> keeps Google One Tap closed meanwhile (GoogleOneTap.jsx).
async function withDialog(signal, run) {
    const browser = await loadLibrary()
    signal.throwIfAborted()
    const cancel = () => browser.WebAuthnAbortService.cancelCeremony()
    signal.addEventListener('abort', cancel, { once: true })
    document.documentElement.dataset.passkeyOpen = ''
    try {
        return await run(browser)
    } finally {
        delete document.documentElement.dataset.passkeyOpen
        signal.removeEventListener('abort', cancel)
    }
}

export const askForPasskey = (optionsJSON, signal) =>
    withDialog(signal, ({ startAuthentication }) => startAuthentication({ optionsJSON }))

export const createPasskey = (optionsJSON, signal) =>
    withDialog(signal, ({ startRegistration }) => startRegistration({ optionsJSON }))

/** Asks the device to drop a passkey the server no longer has. Only some browsers can. */
export async function forgetPasskey(credentialId) {
    try {
        await window.PublicKeyCredential.signalUnknownCredential({ rpId: window.location.hostname, credentialId })
    } catch {
        // Not supported: the person can delete it in their device's settings.
    }
}
