// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// When the Google One Tap prompt may be shown (D-190). The browser and Google
// apply their own cooldown after a dismissal; this one also covers what they
// don't: a visitor who just signed out, and browsers without FedCM.
// It stores a pause and a count only, never anything about the account.

const KEY = 'pf_one_tap'
const DAY_MS = 24 * 60 * 60 * 1000
const DISMISS_PAUSE_DAYS = [1, 7, 30]

export const LOGOUT_PAUSE_MS = DAY_MS

// Used when storage is blocked, so a dismissal still holds until a reload.
let memory = { until: 0, dismissals: 0 }

const read = () => {
    try {
        const stored = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null')
        if (Number.isFinite(stored?.until) && Number.isInteger(stored?.dismissals)) return stored
    } catch {
        // Blocked or malformed: fall back to this page's memory.
    }
    return memory
}

const write = (state) => {
    memory = state
    try {
        globalThis.localStorage?.setItem(KEY, JSON.stringify(state))
    } catch {
        // Storage blocked.
    }
}

export const canPromptOneTap = (now = Date.now()) => {
    const { until } = read()
    // A pause longer than the longest one means the clock changed; ignore it.
    return until <= now || until > now + DISMISS_PAUSE_DAYS.at(-1) * DAY_MS
}

export const recordOneTapDismissal = (now = Date.now()) => {
    const dismissals = Math.max(0, read().dismissals) + 1
    const days = DISMISS_PAUSE_DAYS[Math.min(dismissals, DISMISS_PAUSE_DAYS.length) - 1]
    write({ until: now + days * DAY_MS, dismissals })
}

/** After signing out: no prompt for a day, or longer if a dismissal says so. */
export const pauseOneTapAfterLogout = (now = Date.now()) => {
    const { until, dismissals } = read()
    write({ until: Math.max(until, now + LOGOUT_PAUSE_MS), dismissals })
}

export const resetOneTapDismissals = () => write({ until: 0, dismissals: 0 })
