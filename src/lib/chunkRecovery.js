// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// When a part of the app can't be fetched (D-237). After a new deploy an open
// tab still asks for the old files, which are gone: one reload brings the new
// ones. Never a loop: at most one automatic reload in RETRY_MS, and none when
// the browser can't remember that it tried, or is offline.

const KEY = 'gky-chunk-retry'
export const RETRY_MS = 60 * 1000

// Leaving a page cancels the files it was still fetching, and Safari and Firefox
// report those as failed. Reloading then would cancel the visitor's click and
// bring back the page they just left.
let leavingSince = 0
if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => { leavingSince = Date.now() })
    window.addEventListener('pageshow', () => { leavingSince = 0 })
}
// A click on a download or mailto link also says "leaving" but stays.
export const isLeaving = (now = Date.now()) => now - leavingSince < 10 * 1000

/** Every browser words "this file could not be loaded" its own way. */
export const isChunkError = (error) =>
    /dynamically imported module|importing a module script failed|error loading dynamically|unable to preload|module script/i.test(String(error?.message || error || ''))

/** Reload for the current build. False when it already did, or can't help. */
export function reloadOnce({ reload = () => window.location.reload(), store = () => window.sessionStorage, now = Date.now(), online = navigator.onLine !== false, leaving = isLeaving() } = {}) {
    if (!online || leaving) return false
    try {
        const last = Number(store().getItem(KEY)) || 0
        if (now - last < RETRY_MS) return false
        store().setItem(KEY, String(now))
    } catch {
        return false
    }
    reload()
    return true
}
