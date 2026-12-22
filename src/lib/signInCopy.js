// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What the sign-in dialog says at each point (D-198). Written to fit two lines
// on a desktop and three on a small phone, so the panel never changes size.

export const CONNECTING_AFTER_MS = 1500

const WAITING = {
    checking: 'Checking whether you’re already signed in…',
    preparing: 'Preparing Google sign-in…',
    connecting: 'Connecting to the sign-in service…',
    verifying: 'Verifying your Google account…',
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

/**
 * phase: preparing | connecting | ready | failed. Returns { text, tone }, where
 * tone is wait | ok | error | '' (nothing to say).
 */
export function signInStatus({ phase, slow, waitingFor, failure, recovered, checking, isAuthenticating, error, successMessage }) {
    if (successMessage) return { text: successMessage, tone: 'ok' }
    if (isAuthenticating) return { text: slow ? SLOW.verifying : WAITING.verifying, tone: 'wait' }
    if (phase === 'failed') return { text: FAILED[failure] || FAILED.other, tone: 'error' }
    if (error) return { text: error, tone: 'error' }
    if (phase === 'ready') return recovered ? { text: 'Connected. You can sign in now.', tone: 'ok' } : { text: '', tone: '' }
    if (slow) return { text: SLOW[waitingFor] || SLOW.server, tone: 'wait' }
    return { text: checking ? WAITING.checking : WAITING[phase], tone: 'wait' }
}
