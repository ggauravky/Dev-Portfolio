// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Shared core of the hidden notes (D-164). Pure JS with no DOM or React, so the
// chat function (lib/chat), the static 404 bundle and node --test can import it.
// The code is a way in, not a password: everything shipped to the browser is
// public, so nothing private depends on it.

export const SECRET_CODE = 'iloveyou1227'

/** Exact match only: trimmed and case-folded, never a substring or a near miss. */
export function isSecretCode(value) {
    return typeof value === 'string' && value.trim().toLowerCase() === SECRET_CODE
}

/** Khushi is recognised by her portfolio URL, the one stable field a team entry has. */
export const KHUSHI_PORTFOLIO = 'https://devkhushii.netlify.app/'

const normaliseUrl = (url) => String(url || '').trim().toLowerCase().replace(/\/+$/, '')

export function isKhushi(member) {
    return Boolean(member) && normaliseUrl(member.portfolio) === normaliseUrl(KHUSHI_PORTFOLIO)
}

/**
 * Typed-sequence matcher with a bounded buffer (never longer than the code).
 * `push(char)` returns true when the last characters typed spell the code.
 */
export function createSequenceMatcher(code = SECRET_CODE) {
    let buffer = ''
    return {
        push(char) {
            if (typeof char !== 'string' || char.length !== 1) return false
            buffer = (buffer + char.toLowerCase()).slice(-code.length)
            if (buffer !== code) return false
            buffer = ''
            return true
        },
        reset() { buffer = '' },
        get size() { return buffer.length },
    }
}

/**
 * Counts consecutive taps; `tap()` returns true on exactly the `count`th tap.
 * A gap longer than `idleMs` starts the count again.
 */
export function createTapCounter({ count = 6, idleMs = 5000, now = () => Date.now() } = {}) {
    let taps = 0
    let last = 0
    return {
        tap() {
            const t = now()
            if (taps && t - last > idleMs) taps = 0
            taps += 1
            last = t
            if (taps < count) return false
            taps = 0
            return true
        },
        reset() { taps = 0 },
        get taps() { return taps },
    }
}
