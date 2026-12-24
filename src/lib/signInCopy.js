// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What sign-in says at each point (D-198, D-242). A short wait is written inside
// the button's own slot; only something the visitor must read appears under it.

export const CONNECTING_AFTER_MS = 1500

const WAITING = {
    checking: 'Checking your sign-in…',
    preparing: 'Loading Google sign-in…',
    connecting: 'Connecting to Google sign-in…',
    verifying: 'Signing you in…',
}

const SLOW = {
    server: 'The server is taking longer than usual. It may be waking up, which can take up to a minute.',
    google: 'Google is taking longer than usual to load.',
    verifying: 'Still verifying. The server is taking longer than usual, so please keep this open.',
}

const FAILED = {
    offline: 'You’re offline. Sign-in will get ready again when your connection is back.',
    google: 'Google sign-in couldn’t load. Check your connection, or allow accounts.google.com if you block scripts.',
    other: 'Sign-in is unavailable right now. Please try again in a minute. The rest of the site still works.',
}

const CANCELLED = 'Sign-in wasn’t finished. Press the button to try again.'

const withRetry = (error) => (/try again|try once more/i.test(error) ? error : `${error} Press the button to try again.`)

/** The few words in the button's slot while it isn't ready. */
export const waitingLabel = ({ phase, checking, isAuthenticating }) =>
    WAITING[isAuthenticating ? 'verifying' : checking ? 'checking' : phase] || WAITING.preparing

/**
 * phase: preparing | connecting | ready | failed. Returns { text, tone }, where
 * tone is wait | slow | ok | error | '' (nothing to say). A plain wait is already
 * written in the slot, so only a screen reader needs its text.
 */
export function signInStatus({ phase, slow, waitingFor, failure, recovered, checking, isAuthenticating, error, successMessage, cancelled }) {
    if (successMessage) return { text: successMessage, tone: 'ok' }
    if (isAuthenticating) return slow ? { text: SLOW.verifying, tone: 'slow' } : { text: WAITING.verifying, tone: 'wait' }
    if (phase === 'failed') return { text: FAILED[failure] || FAILED.other, tone: 'error' }
    if (error) return { text: withRetry(error), tone: 'error' }
    if (cancelled && phase === 'ready') return { text: CANCELLED, tone: 'ok' }
    if (phase === 'ready') return recovered ? { text: 'Connected. You can sign in now.', tone: 'ok' } : { text: '', tone: '' }
    if (slow) return { text: SLOW[waitingFor] || SLOW.server, tone: 'slow' }
    return { text: waitingLabel({ phase, checking }), tone: 'wait' }
}
