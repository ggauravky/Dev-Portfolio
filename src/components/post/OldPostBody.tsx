// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useRef } from 'react'
import { copyText } from '../../lib/clipboard'
import { COPY } from '../../lib/motion'
import type { Heading } from './ReadingProgress'

const slugOf = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')

/** Adds a bar with the language and a copy button above a code block. Returns its undo. */
function addCodeBar(pre: HTMLPreElement) {
    const code = pre.querySelector('code')
    const bar = document.createElement('div')
    const language = document.createElement('span')
    const button = document.createElement('button')
    bar.className = 'po-code__bar'
    language.textContent = /language-(\w+)/.exec(code?.className ?? '')?.[1] ?? 'code'
    button.type = 'button'
    button.textContent = 'copy'
    button.setAttribute('aria-live', 'polite')
    let timer = 0
    button.addEventListener('click', async () => {
        const copied = await copyText(code?.textContent ?? pre.textContent ?? '')
        button.textContent = copied ? 'copied' : 'could not copy'
        window.clearTimeout(timer)
        timer = window.setTimeout(() => { button.textContent = 'copy' }, COPY.hold)
    })
    bar.append(language, button)
    pre.before(bar)
    return () => { window.clearTimeout(timer); bar.remove() }
}

/** The body of an old post, stored as HTML in this repository. */
export default function OldPostBody({ html, onHeadings }: { html: string; onHeadings: (headings: Heading[]) => void }) {
    const root = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = root.current
        if (!el) return
        const seen = new Map<string, number>()
        const headings = [...el.querySelectorAll<HTMLElement>('h2, h3')].map((heading, index) => {
            const base = slugOf(heading.textContent ?? '') || `section-${index + 1}`
            const count = (seen.get(base) ?? 0) + 1
            seen.set(base, count)
            heading.id = count === 1 ? base : `${base}-${count}`
            return heading
        })
        onHeadings(headings.filter((h) => h.tagName === 'H2').map((h) => ({ id: h.id, text: (h.textContent ?? '').trim() })))
        const undo = [...el.querySelectorAll('pre')].map(addCodeBar)
        return () => undo.forEach((run) => run())
    }, [html, onHeadings])

    // Post HTML comes from this repository, never from a visitor or the API.
    // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml
    return <div ref={root} className="po-text" dangerouslySetInnerHTML={{ __html: html }} />
}
