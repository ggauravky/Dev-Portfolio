// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

/**
 * Copies text (D-188). The async Clipboard API first; where it is missing or
 * refused (an insecure context, an old WebView), a hidden textarea and
 * execCommand. The textarea goes inside the open dialog, if there is one, so a
 * focus trap can't take the selection away, and focus returns to where it was.
 * Resolves true only when the text really reached the clipboard.
 */
export async function copyText(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch { /* fall through */ }
    const focused = document.activeElement
    const area = document.createElement('textarea')
    try {
        area.value = text
        area.setAttribute('readonly', '')
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
        const host = focused?.closest?.('dialog, [role="dialog"]') || document.body
        host.append(area)
        area.select()
        return document.execCommand('copy')
    } catch {
        return false
    } finally {
        area.remove()
        focused?.focus?.({ preventScroll: true })
    }
}
