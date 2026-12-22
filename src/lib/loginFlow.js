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
        note: ["one click,", "that's it."],
    },
    opening: {
        look: 'busy', done: 0, bad: -1,
        title: 'One moment',
        text: 'Opening your Google account…',
        button: 'Connecting…',
        note: ['hang on.'],
    },
    waking: {
        look: 'busy', done: 0, bad: -1,
        title: 'One moment',
        text: 'The server is slow to answer. If it was asleep, waking takes up to a minute.',
        button: 'Connecting…',
        note: ['hang on.'],
    },
    verifying: {
        look: 'busy', done: 1, bad: -1,
        title: 'One moment',
        text: 'Verifying it is really you…',
        button: 'Signing you in…',
        note: ['hang on.'],
    },
    success: {
        look: 'done', done: 3, bad: -1,
        title: "You're in",
        text: 'Taking you to the home page.',
        button: 'Signed in',
        note: ['yay,', 'you made it!'],
    },
    cancelled: {
        look: 'fail', done: 0, bad: 0,
        title: 'Sign-in cancelled',
        text: 'Nothing was saved. You can try again whenever you like.',
        button: 'Try Google again',
        note: ['oh no,', 'try again.'],
    },
    error: {
        look: 'fail', done: 1, bad: 1,
        title: 'Sign-in failed',
        text: 'Google sign-in was not completed. Please try again.',
        button: 'Try Google again',
        note: ['oh no,', 'try again.'],
    },
    offline: {
        look: 'fail', done: 0, bad: 0,
        title: "You're offline",
        text: 'Reconnect to sign in. The button works again then.',
        button: 'Try Google again',
        note: ['no signal,', 'try again.'],
    },
    restored: {
        look: '', done: 0, bad: -1,
        title: 'Connected again',
        text: 'Continue with your Google account.',
        button: 'Continue with Google',
        note: ["one click,", "that's it."],
    },
    unavailable: {
        look: 'fail', done: 0, bad: 0,
        title: 'Not available yet',
        text: "The sign-in server isn't answering. Please try again in a minute.",
        button: 'Try Google again',
        note: ['oh no,', 'try again.'],
    },
}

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
