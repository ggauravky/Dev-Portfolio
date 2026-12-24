// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Entry for the static public/404.html (D-164), the page Vercel serves with a
// real 404 status. Built separately by scripts/build-404-egg.mjs (no React) and
// linked into dist/404.html only; the page itself is unchanged.

import { closestPage, readablePath } from '../../lib/closestPage.ts'
import { mountFound } from './index.js'
import { registerUnlock } from '../../lib/easterEggs/console.js'
import { copyText } from '../../lib/clipboard.js'

// The address that missed, and the page it probably meant.
const pages = JSON.parse(document.getElementById('pages')?.textContent || '[]')
document.querySelector('.path').textContent = readablePath(location.pathname)
const closest = closestPage(location.pathname, pages)
if (closest) {
    const link = document.createElement('a')
    link.href = closest.path
    link.textContent = closest.title
    document.querySelector('.closest').replaceChildren('Did you mean ', link, '?')
}

// The copy icon beside "Email me" (EmailAction, without React). It works only
// with JS, so it is hidden until here.
const copy = document.querySelector('.copy')
if (copy) {
    const [address, status] = [copy.dataset.email, copy.nextElementSibling]
    let timer = 0
    copy.hidden = false
    copy.addEventListener('click', async () => {
        const ok = await copyText(address)
        window.clearTimeout(timer)
        copy.dataset.state = ok ? 'copied' : 'failed'
        status.textContent = ok ? 'Copied' : address
        // Refused: the address stays, selected, so it can be copied by hand.
        if (!ok) { window.getSelection()?.selectAllChildren(status); return }
        timer = window.setTimeout(() => { copy.dataset.state = 'idle'; status.textContent = '' }, 2000)
    })
}

mountFound({ rail: document.querySelector('.rail') })
registerUnlock()
