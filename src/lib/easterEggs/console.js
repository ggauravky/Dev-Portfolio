// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// unlock("…") in the developer console (D-164). Silent until called with the
// exact code; prints nothing at load. Never evaluates its argument, never opens
// the chat, the 404 note or the tab change. Never replaces someone else's
// `unlock` global.

import { isSecretCode } from './secret.js'
import { CONSOLE_NOTE } from './notes.js'

const MARK = Symbol.for('gky.unlock')

const SERIF = "font-family: Newsreader, Georgia, serif"
const MONO = "font-family: 'JetBrains Mono', ui-monospace, monospace"
const PAPER = 'color: #EDEAE3'
const MUTED = 'color: #9C978C'
const ROSE = 'color: #E3A3AD'

function printNote() {
    const { title, rows, aside, sign } = CONSOLE_NOTE
    const width = Math.max(...rows.map(([key]) => key.length)) + 2
    const table = rows.map(([key, value]) => `${`${key}`.padEnd(width)}${value}`).join('\n')
    /* eslint-disable no-console */
    console.log(`%c${title}`, `${SERIF}; ${PAPER}; font-size: 18px; padding: 8px 0 4px`)
    console.log(`%c${table}`, `${MONO}; ${PAPER}; font-size: 12px; line-height: 1.8`)
    console.log(`%c${aside}`, `${SERIF}; ${MUTED}; font-style: italic; font-size: 13px; padding-top: 4px`)
    console.log(`%c${sign} %c♡`, `${MONO}; ${MUTED}; font-size: 11px; padding-bottom: 8px`, `${ROSE}; font-size: 13px`)
    /* eslint-enable no-console */
}

function unlock(code) {
    if (!isSecretCode(code)) return 'Nothing to unlock.'
    printNote()
    return undefined
}
unlock[MARK] = true

/** Registers window.unlock once. Safe to call repeatedly (Strict Mode, two entry points). */
export function registerUnlock(target = typeof window === 'undefined' ? null : window) {
    if (!target) return false
    if ('unlock' in target) return Boolean(target.unlock && target.unlock[MARK])
    Object.defineProperty(target, 'unlock', { value: unlock, configurable: true, enumerable: false, writable: false })
    return true
}

export { unlock }
