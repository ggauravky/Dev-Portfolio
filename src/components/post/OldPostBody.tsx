// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { memo, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import CopyButton from '../controls/CopyButton'
import '../controls/emailAction.css'
import type { Heading } from './ReadingProgress'

const slugOf = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')

type CodeBar = { id: string; bar: HTMLElement; language: string; code: string }

/** Puts an empty bar above a code block; React fills it (the CopyButton) below. */
function addCodeBar(pre: HTMLPreElement, index: number): CodeBar {
    const code = pre.querySelector('code')
    const bar = document.createElement('div')
    bar.className = 'po-code__bar'
    pre.before(bar)
    return {
        id: `code-${index}`,
        bar,
        language: /language-(\w+)/.exec(code?.className ?? '')?.[1] ?? 'code',
        code: code?.textContent ?? pre.textContent ?? '',
    }
}

/** Never drawn again for the same HTML, so the added bars stay. */
const PostHtml = memo(function PostHtml({ html, root }: { html: string; root: RefObject<HTMLDivElement> }) {
    // Post HTML comes from this repository, never from a visitor or the API.
    // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml
    return <div ref={root} className="po-text" dangerouslySetInnerHTML={{ __html: html }} />
})

/** The body of an old post, stored as HTML in this repository. */
export default function OldPostBody({ html, onHeadings }: { html: string; onHeadings: (headings: Heading[]) => void }) {
    const root = useRef<HTMLDivElement>(null)
    const [bars, setBars] = useState<CodeBar[]>([])
    const [emails, setEmails] = useState<{ slot: HTMLElement; email: string }[]>([])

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
        const added = [...el.querySelectorAll('pre')].map(addCodeBar)
        setBars(added)
        // The posts' own "Email me" links get the copy icon of EmailAction.
        const mails = [...el.querySelectorAll<HTMLAnchorElement>('a[href^="mailto:"]')].map((link) => {
            const slot = document.createElement('span')
            slot.className = 'ds-email ds-email--text'
            link.replaceWith(slot)
            slot.append(link)
            return { slot, link, email: decodeURIComponent(link.pathname) }
        })
        setEmails(mails)
        return () => {
            setBars([])
            setEmails([])
            added.forEach(({ bar }) => bar.remove())
            mails.forEach(({ slot, link }) => slot.replaceWith(link))
        }
    }, [html, onHeadings])

    return (
        <>
            <PostHtml html={html} root={root} />
            {bars.map(({ id, bar, language, code }) => createPortal(
                <><span>{language}</span><CopyButton value={code} name={`Copy code: ${language}`} /></>, bar, id,
            ))}
            {emails.map(({ slot, email }, index) => createPortal(
                <CopyButton value={email} iconOnly size="inline" name="Copy email address" tip={email} />, slot, `email-${index}`,
            ))}
        </>
    )
}
