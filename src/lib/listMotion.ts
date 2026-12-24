// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { prefersReducedMotion } from './motion'

const ENTER = 'cubic-bezier(.22, 1, .36, 1)'
const MOVE_MS = 400
const LEAVE_MS = 350

type Seen = { top: number; el: HTMLElement }

/**
 * When a list changes, rows that stay glide to their new place, rows that leave
 * fade where they were, and new ones fade in. Rows are `[data-row]` inside a
 * positioned `root`; only those on screen are animated. `key` names the list shown.
 */
export function useListMotion(root: RefObject<HTMLElement | null>, key: string): void {
    const before = useRef<Map<string, Seen> | null>(null)
    const shownKey = useRef(key)

    useLayoutEffect(() => {
        const list = root.current
        if (!list) return
        const origin = list.getBoundingClientRect().top
        const now = new Map<string, Seen>()
        for (const el of list.querySelectorAll<HTMLElement>('[data-row]')) {
            if (el.offsetParent) now.set(el.dataset.row ?? '', { top: el.getBoundingClientRect().top - origin, el })
        }
        const old = before.current
        before.current = now
        if (!old || shownKey.current === key || prefersReducedMotion()) return
        shownKey.current = key

        const visible = (top: number) => top + origin > -200 && top + origin < window.innerHeight + 200
        for (const [slug, { top, el }] of now) {
            const from = old.get(slug)?.top
            if (!visible(top) && (from === undefined || !visible(from))) continue
            if (from === undefined) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: LEAVE_MS, easing: ENTER })
            else if (from !== top) el.animate([{ transform: `translateY(${from - top}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: ENTER })
        }
        for (const [slug, { top, el }] of old) {
            if (now.has(slug) || !visible(top)) continue
            const ghost = document.createElement('div')
            ghost.className = 'pl-ghost'
            ghost.inert = true
            ghost.style.top = `${top}px`
            ghost.innerHTML = el.innerHTML
            list.append(ghost)
            ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE_MS, easing: ENTER, fill: 'forwards' }).finished
                .finally(() => ghost.remove()).catch(() => {})
        }
    })
}
