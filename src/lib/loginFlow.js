// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What /login says in each state (D-194). `done` steps are finished; `bad` is
// the step that failed. Notes use only the letters in the handwriting font
// (lowercase and . , ' - ? !).

export const STEPS = ['Choose account', 'Verify', 'Sign in']

export const LOGIN_VIEWS = {
    idle: {
        look: '', done: 0, bad: -1,
        title: 'Welcome',
        text: 'Continue with your Google account.',
        button: 'Continue with Google',
    },
    opening: {
        look: 'busy', done: 0, bad: -1,
        title: 'One moment',
        text: 'Opening your Google account…',
        button: 'Connecting…',
    },
    waking: {
        look: 'busy', done: 0, bad: -1,
        title: 'One moment',
        text: 'The server is slow to answer. If it was asleep, waking takes up to a minute.',
        button: 'Connecting…',
    },
    verifying: {
        look: 'busy', done: 1, bad: -1,
        title: 'One moment',
        text: 'Verifying it is really you…',
        button: 'Signing you in…',
    },
    success: {
        look: 'done', done: 3, bad: -1,
        title: "You're in",
        text: 'Taking you to the home page.',
        button: 'Signed in',
    },
    cancelled: {
        look: 'fail', done: 0, bad: 0,
        title: 'Sign-in cancelled',
        text: 'Nothing was saved. You can try again whenever you like.',
        button: 'Try Google again',
    },
    error: {
        look: 'fail', done: 1, bad: 1,
        title: 'Sign-in failed',
        text: 'Google sign-in was not completed. Please try again.',
        button: 'Try Google again',
    },
    offline: {
        look: 'fail', done: 0, bad: 0,
        title: "You're offline",
        text: 'Reconnect to sign in. The button works again then.',
        button: 'Try Google again',
    },
    restored: {
        look: '', done: 0, bad: -1,
        title: 'Connected again',
        text: 'Continue with your Google account.',
        button: 'Continue with Google',
    },
    unavailable: {
        look: 'fail', done: 0, bad: 0,
        title: 'Not available yet',
        text: "The sign-in server isn't answering. Please try again in a minute.",
        button: 'Try Google again',
    },
}

// Passkey steps (D-256). `via` puts the spinner on the passkey button, and
// `cancel` offers a way out in the card.
const PASSKEY = 'Sign in with passkey'
const passkeyView = (title, text, more) => ({ look: '', done: 0, bad: -1, button: 'Continue with Google', passkey: PASSKEY, title, text, ...more })
const passkeyBusy = (text, more) => passkeyView('One moment', text, { look: 'busy', via: 'passkey', ...more })
const passkeyFailed = (title, text, done = 0) => passkeyView(title, text, { look: 'fail', done, bad: done })

Object.assign(LOGIN_VIEWS, {
    passkeyOpening: passkeyBusy('Getting your passkey ready…', { passkey: 'Connecting…' }),
    passkeyWaking: passkeyBusy('The server is slow to answer. If it was asleep, waking takes up to a minute.', { passkey: 'Connecting…', cancel: true }),
    passkeyReady: passkeyView('Ready now', 'That took a while. Press the passkey button once more to open it.'),
    passkeyPrompt: passkeyBusy('Follow the steps your device shows to use your passkey.', { passkey: 'Waiting for your passkey…', cancel: true }),
    passkeyVerifying: passkeyBusy('Verifying it is really you…', { done: 1, passkey: 'Signing you in…' }),
    passkeySlow: passkeyBusy('The server is slow to answer. Please keep this page open.', { done: 1, passkey: 'Signing you in…' }),
    passkeyCancelled: passkeyView('No passkey used', 'The request was closed or ran out of time. Try again, or continue with Google.'),
    passkeyAgain: passkeyView('Once more, please', 'That request ran out. Press the passkey button again.'),
    passkeyRejected: passkeyFailed('Passkey not accepted', 'It may have been removed. Continue with Google instead.', 1),
    passkeyUnusable: passkeyFailed("Passkey didn't work", 'It could not be used in this browser. Continue with Google instead.'),
    passkeyUnanswered: passkeyFailed('No answer yet', 'The server did not reply, and you are not signed in. Please try again in a minute.', 1),
    passkeyLimit: passkeyFailed('Too many tries', 'Wait a minute, then try again.'),
})
LOGIN_VIEWS.waking.cancel = true

/** The first view for the `status` the server put in the URL. Anything else is a plain visit. */
export function viewFromSearch(search) {
    const status = new URLSearchParams(search).get('status')
    if (status === 'success') return 'verifying'
    return status === 'cancelled' || status === 'error' ? status : 'idle'
}

/** The button may only ever open Google's own sign-in page. */
export function isGoogleAuthorizationUrl(value) {
    try {
        const url = new URL(value)
        return url.origin === 'https://accounts.google.com' && url.pathname.startsWith('/o/oauth2/')
    } catch {
        return false
    }
}
