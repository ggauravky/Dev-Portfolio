const GOOGLE_IDENTITY_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const SCRIPT_SELECTOR = `script[src="${GOOGLE_IDENTITY_SCRIPT_URL}"]`
const SCRIPT_TIMEOUT_MS = 12000
const NONCE_REFRESH_MARGIN_MS = 60 * 1000

let googleScriptPromise = null
let attempt = null // { clientId, refreshAt } of the nonce the Google client holds
let attemptPromise = null
// The popup can open over a page that has its own button: the latest one answers,
// and closing it hands the credential back to the page's.
let credentialHandlers = []

const getGoogleIdentityApi = () => globalThis.window?.google?.accounts?.id || null

const removeFailedScript = () => {
    const script = document.querySelector(SCRIPT_SELECTOR)
    if (script?.dataset.googleIdentityState === 'error') {
        script.remove()
    }
}

export const loadGoogleIdentity = ({ retry = false } = {}) => {
    if (!globalThis.window || !globalThis.document) {
        return Promise.reject(new Error('Google Sign-In requires a browser environment'))
    }

    if (getGoogleIdentityApi()) return Promise.resolve(getGoogleIdentityApi())

    if (retry) {
        googleScriptPromise = null
        removeFailedScript()
    }

    if (googleScriptPromise) return googleScriptPromise

    googleScriptPromise = new Promise((resolve, reject) => {
        let script = document.querySelector(SCRIPT_SELECTOR)
        const isExistingScript = Boolean(script)

        if (!script) {
            script = document.createElement('script')
            script.src = GOOGLE_IDENTITY_SCRIPT_URL
            script.async = true
            script.defer = true
            script.dataset.googleIdentity = 'true'
            script.dataset.googleIdentityState = 'loading'
        }

        let settled = false
        const cleanup = () => {
            clearTimeout(timeoutId)
            script.removeEventListener('load', handleLoad)
            script.removeEventListener('error', handleError)
        }
        const fail = () => {
            if (settled) return
            settled = true
            script.dataset.googleIdentityState = 'error'
            cleanup()
            reject(Object.assign(new Error('Google sign-in couldn’t load.'), { kind: 'google' }))
        }
        const handleLoad = () => {
            if (settled) return
            const api = getGoogleIdentityApi()
            if (!api) {
                fail()
                return
            }
            settled = true
            script.dataset.googleIdentityState = 'loaded'
            cleanup()
            resolve(api)
        }
        const handleError = () => fail()
        const timeoutId = globalThis.setTimeout(fail, SCRIPT_TIMEOUT_MS)

        script.addEventListener('load', handleLoad, { once: true })
        script.addEventListener('error', handleError, { once: true })

        if (isExistingScript && script.dataset.googleIdentityState === 'loaded') {
            handleLoad()
        } else if (!isExistingScript) {
            document.head.appendChild(script)
        }
    }).catch((error) => {
        googleScriptPromise = null
        throw error
    })

    return googleScriptPromise
}

/**
 * Makes the shared Google client ready for one sign-in attempt. The button and
 * One Tap use the same client, so they also share its nonce: Google keeps only
 * the last initialize() call. The nonce works once and for a few minutes, so a
 * used or nearly expired one is replaced here.
 */
export const initializeGoogleIdentity = async ({ clientId, getNonce, onCredential, retry = false }) => {
    const normalizedClientId = String(clientId || '').trim()
    if (!normalizedClientId) throw new Error('Google Sign-In is not configured.')

    const api = await loadGoogleIdentity({ retry })

    if (!attempt || attempt.clientId !== normalizedClientId || attempt.refreshAt <= Date.now()) {
        attemptPromise ||= getNonce()
            .then(({ nonce, expiresInSeconds }) => {
                if (!nonce) throw new Error('Unable to start Google Sign-In.')
                api.initialize({
                    client_id: normalizedClientId,
                    callback: (response) => {
                        attempt = null // The nonce is spent, whatever the server answers.
                        credentialHandlers.at(-1)?.(response)
                    },
                    nonce,
                    // Never sign anyone in without a click, on either surface.
                    auto_select: false,
                    button_auto_select: false,
                    use_fedcm_for_button: true,
                    itp_support: true,
                    ux_mode: 'popup',
                })
                attempt = {
                    clientId: normalizedClientId,
                    refreshAt: Date.now() + Number(expiresInSeconds) * 1000 - NONCE_REFRESH_MARGIN_MS,
                }
            })
            .finally(() => { attemptPromise = null })
        await attemptPromise
    }

    credentialHandlers = [...credentialHandlers.filter((handler) => handler !== onCredential), onCredential]
    return { api, refreshAt: attempt.refreshAt }
}

/**
 * Shows Google's One Tap prompt. Under FedCM the browser reports only skipped
 * and dismissed moments, so those are the only ones read. `onDismiss` runs when
 * the prompt went away without a credential and we didn't cancel it.
 */
export const promptGoogleOneTap = ({ api, onDismiss }) => {
    let settled = false
    api.prompt((notification) => {
        if (settled) return
        const dismissed = notification?.isDismissedMoment?.()
        if (!dismissed && !notification?.isSkippedMoment?.()) return
        settled = true
        // Dismissed moments are a returned credential or a cancel, not a refusal.
        if (!dismissed) onDismiss?.()
    })
    return () => {
        if (settled) return
        settled = true
        api.cancel()
    }
}

/** Google draws the button; its own dark and light styles follow our theme. */
export const renderGoogleSignInButton = ({ api, container, width, theme = 'light', onClick }) => {
    container.replaceChildren()
    api.renderButton(container, {
        type: 'standard',
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        logo_alignment: 'left',
        width,
        click_listener: onClick,
    })
}

export const disableGoogleAutoSelect = () => {
    getGoogleIdentityApi()?.disableAutoSelect?.()
}

export const clearGoogleCredentialHandler = (handler) => {
    credentialHandlers = credentialHandlers.filter((one) => one !== handler)
}

export const _resetGoogleIdentityForTests = () => {
    googleScriptPromise = null
    attempt = null
    attemptPromise = null
    credentialHandlers = []
}
