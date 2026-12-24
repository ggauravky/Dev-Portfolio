// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The hidden 404 note (D-164), wired for one 404 page: the triggers, one shared
// open state (never two notes), the tab change while it is open, and cleanup.
// Used by src/pages/NotFound.jsx and by the static public/404.html bundle
// (static404.js). The note's code and styles load only on the first trigger.

import { mountTriggers } from './triggers.js'

/**
 * Mounts on a 404 page. Returns a cleanup that closes and restores everything.
 * @param {{ rail?: Element | null, doc?: Document }} [options]
 */
export function mountFound({ rail, doc = document } = {}) {
    let state = 'idle' // idle → loading → open → idle
    let dialog = null
    let restoreTab = null
    let alive = true

    const onClosed = () => {
        restoreTab?.()
        restoreTab = null
        dialog = null
        state = 'idle'
        triggers.reset()
    }

    const open = async () => {
        if (state !== 'idle') return
        state = 'loading'
        try {
            const [{ openFoundDialog }, { applyTabTheme }] = await Promise.all([import('./dialog.js'), import('./tab.js')])
            if (!alive || state !== 'loading') return
            dialog = openFoundDialog({ doc, onClose: onClosed })
            restoreTab = applyTabTheme(doc)
            state = 'open'
        } catch {
            state = 'idle'
        }
    }

    const triggers = mountTriggers({ rail, onTrigger: open, doc })

    return function destroy() {
        alive = false
        triggers.destroy()
        if (dialog) dialog.close(true)
        else onClosed()
    }
}
