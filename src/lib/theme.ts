// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Light and dark theme.
//
// The inline script in index.html applies the same rules before first paint, so
// a reload never flashes. Change both together: scripts/theme.test.mjs runs that
// script and compares it with this file.

export type Theme = 'light' | 'dark'
export type ThemeChoice = Theme | 'system'

const KEY = 'theme'
const CHANGE = 'themechange'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const GROUND = { light: '#FBFAF9', dark: '#0C0C0C' }

/** An unknown or missing value means the visitor has not chosen: follow the OS. */
export function resolveTheme(stored: string | null, systemDark: boolean): Theme {
    if (stored === 'light' || stored === 'dark') return stored
    return systemDark ? 'dark' : 'light'
}

// Storage can be blocked (private mode, strict cookie settings).
function readStored(): string | null {
    try {
        return localStorage.getItem(KEY)
    } catch {
        return null
    }
}

export function getThemeChoice(): ThemeChoice {
    const stored = readStored()
    return stored === 'light' || stored === 'dark' ? stored : 'system'
}

export function getTheme(): Theme {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function syncBrowserBar(): void {
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', GROUND[getTheme()])
}

function apply(stored: string | null): void {
    const theme = resolveTheme(stored, matchMedia(DARK_QUERY).matches)
    if (theme === getTheme()) return
    const root = document.documentElement
    // Everything changes colour at once: no element fades behind the others.
    root.classList.add('theme-switching')
    root.classList.toggle('dark', theme === 'dark')
    syncBrowserBar()
    window.dispatchEvent(new Event(CHANGE))
    void document.body.offsetHeight
    root.classList.remove('theme-switching')
}

/** For useSyncExternalStore: calls back after every change of theme. */
export function subscribeTheme(onChange: () => void): () => void {
    window.addEventListener(CHANGE, onChange)
    return () => window.removeEventListener(CHANGE, onChange)
}

/** 'system' forgets the choice and follows the OS again. */
export function setThemeChoice(choice: ThemeChoice): void {
    try {
        if (choice === 'system') localStorage.removeItem(KEY)
        else localStorage.setItem(KEY, choice)
    } catch {
        // Not saved, but it still applies to this visit.
    }
    apply(choice === 'system' ? null : choice)
}

/** Follows OS changes until the visitor chooses, and choices made in other tabs. */
export function followSystemTheme(): () => void {
    syncBrowserBar()
    const query = matchMedia(DARK_QUERY)
    const onSystem = () => {
        if (getThemeChoice() === 'system') apply(null)
    }
    const onStorage = (event: StorageEvent) => {
        if (event.key === KEY || event.key === null) apply(readStored())
    }
    query.addEventListener('change', onSystem)
    window.addEventListener('storage', onStorage)
    return () => {
        query.removeEventListener('change', onSystem)
        window.removeEventListener('storage', onStorage)
    }
}
