// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The floating Ask pill (D-141, D-144): the site assistant's entry, fixed at
// the bottom centre on every page and width. It opens the existing chat
// (openChat), never the search palette, and renders nothing when the chat is
// switched off (CHAT_ENABLED).
// - One real field everywhere: tapping or clicking focuses it (on phones the
//   keyboard opens). Enter or the lime arrow opens the chat with the question,
//   which the chat sends once; an empty field just opens the chat.
// - While its field has focus on a phone, it rides above the on-screen
//   keyboard (visualViewport), so the field is never under the keys.
//
// It stays visible while scrolling and over the footer: pages reserve room
// for it instead (--dock-space). It hides only when it would conflict:
// - an overlay is open (the chat, the mobile drawer, any aria-modal dialog);
// - on touch screens, a text field elsewhere on the page has focus, so the
//   keyboard belongs to that field.

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'
import { DURATION, EASE_CSS, prefersReducedMotion } from '../../lib/motion'
import { useAmbient } from '../../lib/ambient'

const PLACEHOLDER = 'Ask anything about Gaurav...'
const TEXT_ENTRY = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, select, [contenteditable="true"]'
const FINE_QUERY = '(hover: hover) and (pointer: fine)'

const overlayOpen = () => {
    const root = document.documentElement
    return root.classList.contains('chat-open')
        || 'navOpen' in root.dataset
        || Boolean(document.querySelector('[aria-modal="true"]'))
}

// The send arrow leaves upward and comes back from below on submit (WAAPI:
// no re-render, nothing left on the element afterwards).
const SEND_KEYFRAMES = [
    { transform: 'translate3d(0, 0, 0)', opacity: 1 },
    { transform: 'translate3d(0, -14px, 0)', opacity: 0, offset: 0.42 },
    { transform: 'translate3d(0, 12px, 0)', opacity: 0, offset: 0.43 },
    { transform: 'translate3d(0, 0, 0)', opacity: 1 },
]

const isPageTextField = (el) => el instanceof Element
    && el.matches(TEXT_ENTRY)
    && !el.closest('[aria-modal="true"], .ask-float')

function useFinePointer() {
    const [fine, setFine] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(FINE_QUERY).matches)
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined
        const mql = window.matchMedia(FINE_QUERY)
        const update = () => setFine(mql.matches)
        mql.addEventListener('change', update)
        return () => mql.removeEventListener('change', update)
    }, [])
    return fine
}

function FloatingAsk() {
    const fine = useFinePointer()
    // Starts hidden for one frame so it enters with its slide-up.
    const [hidden, setHidden] = useState(true)
    // Hidden for another field's keyboard: out of the tab order then. Hidden
    // for an overlay it stays focusable, so a closing chat can hand focus back.
    const [inert, setInert] = useState(false)
    const [value, setValue] = useState('')
    const rootRef = useRef(null)
    const inputRef = useRef(null)
    const arrowRef = useRef(null)
    // The beam and the icon's idle tilt pause in a hidden tab (D-148).
    useAmbient(rootRef, CHAT_ENABLED)

    useEffect(() => {
        if (!CHAT_ENABLED) return undefined
        let frame = 0
        let typing = false

        const apply = () => {
            const overlay = overlayOpen()
            const keyboardElsewhere = typing && !rootRef.current?.contains(document.activeElement)
            setHidden(overlay || keyboardElsewhere)
            setInert(!overlay && keyboardElsewhere)
        }
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; apply() })
        }

        // Only touch screens give the keyboard to another field.
        const touch = () => typeof window.matchMedia === 'function' && !window.matchMedia(FINE_QUERY).matches
        const onFocusIn = (event) => {
            typing = touch() && isPageTextField(event.target)
            schedule()
        }
        const onFocusOut = () => {
            window.setTimeout(() => {
                typing = touch() && isPageTextField(document.activeElement)
                schedule()
            }, 0)
        }

        schedule()
        // Overlays: the chat and drawer flag <html>; dialogs mount into <body>.
        const rootMo = new MutationObserver(schedule)
        rootMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-nav-open'] })
        const bodyMo = new MutationObserver(schedule)
        bodyMo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal'] })
        document.addEventListener('focusin', onFocusIn)
        document.addEventListener('focusout', onFocusOut)

        return () => {
            cancelAnimationFrame(frame)
            rootMo.disconnect()
            bodyMo.disconnect()
            document.removeEventListener('focusin', onFocusIn)
            document.removeEventListener('focusout', onFocusOut)
        }
    }, [])

    // Phones: while the field has focus, lift the pill by the part of the
    // layout viewport the keyboard covers (0 when the browser resizes instead).
    useEffect(() => {
        const vv = window.visualViewport
        const root = rootRef.current
        if (!CHAT_ENABLED || !vv || !root) return undefined
        let frame = 0
        const sync = () => {
            frame = 0
            const focused = document.activeElement === inputRef.current
            const covered = focused ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0
            root.style.setProperty('--ask-kb', `${Math.round(covered)}px`)
            if (focused && covered > 0) root.setAttribute('data-kb', '')
            else root.removeAttribute('data-kb')
        }
        const schedule = () => { if (!frame) frame = requestAnimationFrame(sync) }
        vv.addEventListener('resize', schedule)
        vv.addEventListener('scroll', schedule)
        const input = inputRef.current
        input?.addEventListener('focus', schedule)
        input?.addEventListener('blur', schedule)
        return () => {
            cancelAnimationFrame(frame)
            vv.removeEventListener('resize', schedule)
            vv.removeEventListener('scroll', schedule)
            input?.removeEventListener('focus', schedule)
            input?.removeEventListener('blur', schedule)
        }
    }, [])

    if (!CHAT_ENABLED) return null

    const off = hidden && inert
    const ask = () => {
        const question = value.trim()
        setValue('')
        const arrow = arrowRef.current
        if (arrow && typeof arrow.animate === 'function' && !prefersReducedMotion()) {
            arrow.animate(SEND_KEYFRAMES, { duration: DURATION.slow, easing: EASE_CSS })
        }
        // On touch, drop the keyboard first; the chat's own composer takes over,
        // and closing the chat must not pop this field's keyboard back up.
        if (!fine) inputRef.current?.blur()
        openChat(question || undefined)
    }

    return (
        <div ref={rootRef} className="ask-float" data-hidden={hidden ? '' : undefined}>
            <form
                className="ask-float__pill"
                onSubmit={(event) => {
                    event.preventDefault()
                    ask()
                }}
            >
                {/* The border beam (owner-approved): a soft highlight travelling the hairline. */}
                <span className="ask-float__beam" aria-hidden="true" />
                <MessageCircle className="ask-float__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                <input
                    ref={inputRef}
                    className="ask-float__input"
                    type="text"
                    name="question"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onFocus={prefetchChat}
                    onPointerEnter={prefetchChat}
                    onTouchStart={prefetchChat}
                    onKeyDown={(event) => {
                        if (event.key === 'Escape') event.currentTarget.blur()
                    }}
                    placeholder={PLACEHOLDER}
                    aria-label="Ask anything about Gaurav"
                    autoComplete="off"
                    enterKeyHint="send"
                    maxLength={500}
                    tabIndex={off ? -1 : undefined}
                />
                <button
                    type="submit"
                    className="ask-float__send"
                    aria-label="Ask"
                    onPointerEnter={prefetchChat}
                    // Keep the field focused on tap so the keyboard doesn't
                    // drop and shift the pill before the submit lands.
                    onPointerDown={(event) => { if (event.pointerType !== 'mouse') event.preventDefault() }}
                    tabIndex={off ? -1 : undefined}
                >
                    <ArrowUp ref={arrowRef} size={16} strokeWidth={2} aria-hidden="true" />
                </button>
            </form>
        </div>
    )
}
export default FloatingAsk
