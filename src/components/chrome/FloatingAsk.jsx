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
// - While idle (empty, unfocused) the hint cycles through questions the
//   assistant can answer, picked for the current page (askSuggestions.js,
//   D-151). It is a separate aria-hidden layer over the field, never the
//   field's value: focus, typing, an IME composition, a hover or a hidden tab
//   holds it, and it never touches what the visitor typed. Sending an empty
//   field asks the question on screen (the generic invitation opens the chat).
//
// It stays visible while scrolling and over the footer: pages reserve room
// for it instead (--dock-space). It hides only when it would conflict:
// - an overlay is open (the chat, the mobile drawer, any aria-modal dialog);
// - on touch screens, a text field elsewhere on the page has focus, so the
//   keyboard belongs to that field.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'
import { DURATION, EASE_CSS, EASE_ENTER_CSS, EASE_EXIT_CSS, MOTION, prefersReducedMotion } from '../../lib/motion'
import { useAmbient } from '../../lib/ambient'

import { ASK_PLACEHOLDER, isQuestion, suggestionsFor } from './askSuggestions'

// Each suggestion stays long enough to read, then rises out as the next one
// rises in (D-151): out 220 ms (the page-exit timing), in 460 ms (page-in).
const HINT_HOLD = 4500
const HINT_OUT = [
    { opacity: 1, translate: '0 0' },
    { opacity: 0, translate: '0 -6px' },
]
const HINT_IN = [
    { opacity: 0, translate: '0 8px' },
    { opacity: 1, translate: '0 0' },
]
// Enter fires keydown right after an IME commit in Safari; ignore it then.
const COMPOSE_GRACE = 80
// A double tap on the arrow, or Enter plus a tap, asks once.
const SUBMIT_GUARD = 600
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
    const [focused, setFocused] = useState(false)
    const [composing, setComposing] = useState(false)
    const rootRef = useRef(null)
    const inputRef = useRef(null)
    const arrowRef = useRef(null)
    const hintRef = useRef(null)
    const hoverRef = useRef(false)
    const composeEndRef = useRef(0)
    const submitRef = useRef(0)
    const enteringRef = useRef(false)

    // The page's suggestions. A case study's questions name the project, read
    // from the page's h1 once the route has rendered.
    const { pathname } = useLocation()
    const [title, setTitle] = useState('')
    useEffect(() => {
        setTitle('')
        if (!/^\/projects\/[^/]+\/?$/.test(pathname)) return undefined
        const timer = window.setTimeout(() => {
            setTitle(document.querySelector('main h1')?.textContent?.trim() || '')
        }, MOTION.enter)
        return () => window.clearTimeout(timer)
    }, [pathname])
    const hints = useMemo(() => suggestionsFor(pathname, title), [pathname, title])
    const [hintAt, setHintAt] = useState(0)
    useEffect(() => { setHintAt(0) }, [hints])
    const hint = hints[hintAt] || ASK_PLACEHOLDER
    const showHint = value === '' && !composing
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

    // The idle cycle: one timer, running only while the field is empty, not
    // focused, not hidden and motion is allowed. Each tick holds instead of
    // moving while the pill is hovered or the tab is hidden.
    const cycling = CHAT_ENABLED && showHint && !focused && !hidden && hints.length > 1 && !prefersReducedMotion()
    useEffect(() => {
        if (!cycling) return undefined
        const pill = rootRef.current?.querySelector('.ask-float__pill')
        let timer = 0
        let out = null
        const tick = () => {
            const el = hintRef.current
            if (!el || document.hidden || hoverRef.current || typeof el.animate !== 'function') {
                timer = window.setTimeout(tick, HINT_HOLD)
                return
            }
            pill?.setAttribute('data-hint-moving', '')
            out = el.animate(HINT_OUT, { duration: MOTION.pageOut, easing: EASE_EXIT_CSS, fill: 'forwards' })
            out.onfinish = () => {
                enteringRef.current = true
                setHintAt((i) => (i + 1) % hints.length)
            }
        }
        timer = window.setTimeout(tick, HINT_HOLD)
        return () => {
            window.clearTimeout(timer)
            // Interrupted mid-exit (focus, typing): the current words come
            // straight back, still and whole.
            if (out && out.playState !== 'finished') {
                out.cancel()
                pill?.removeAttribute('data-hint-moving')
            }
        }
    }, [cycling, hintAt, hints])

    // The next suggestion rises in, in the same frame the old one finished
    // leaving, so nothing flashes between them.
    useLayoutEffect(() => {
        const el = hintRef.current
        if (!enteringRef.current || !el) return
        enteringRef.current = false
        el.getAnimations().forEach((a) => a.cancel())
        const pill = rootRef.current?.querySelector('.ask-float__pill')
        const done = () => pill?.removeAttribute('data-hint-moving')
        if (typeof el.animate !== 'function') { done(); return }
        const enter = el.animate(HINT_IN, { duration: MOTION.pageIn, easing: EASE_ENTER_CSS })
        enter.onfinish = done
        enter.oncancel = done
    }, [hintAt])

    if (!CHAT_ENABLED) return null
    const off = hidden && inert
    // What the arrow would ask right now: the typed text, else the suggestion
    // on screen (the generic invitation asks nothing and just opens the chat).
    const pending = value.trim() || (showHint && isQuestion(hint) ? hint : '')
    const ask = () => {
        const now = performance.now()
        if (now - submitRef.current < SUBMIT_GUARD) return
        submitRef.current = now
        const question = pending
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
                onPointerEnter={(event) => { if (event.pointerType === 'mouse') hoverRef.current = true }}
                onPointerLeave={() => { hoverRef.current = false }}
            >
                {/* The border beam (owner-approved): a soft highlight travelling the hairline. */}
                <span className="ask-float__beam" aria-hidden="true" />
                <MessageCircle className="ask-float__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                <span className="ask-float__field">
                    <input
                        ref={inputRef}
                        className="ask-float__input"
                        type="text"
                        name="question"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        onFocus={() => { setFocused(true); prefetchChat() }}
                        onBlur={() => setFocused(false)}
                        onCompositionStart={() => setComposing(true)}
                        onCompositionEnd={() => { setComposing(false); composeEndRef.current = performance.now() }}
                        onPointerEnter={prefetchChat}
                        onTouchStart={prefetchChat}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') event.currentTarget.blur()
                            // Enter that commits an IME composition is not a send.
                            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229
                                || performance.now() - composeEndRef.current < COMPOSE_GRACE)) event.preventDefault()
                        }}
                        placeholder={ASK_PLACEHOLDER}
                        aria-label="Ask anything about Gaurav"
                        autoComplete="off"
                        enterKeyHint="send"
                        maxLength={500}
                        tabIndex={off ? -1 : undefined}
                    />
                    {/* The suggestion layer: never the field's value, never read out. */}
                    <span ref={hintRef} className="ask-float__hint" data-show={showHint ? '' : undefined} aria-hidden="true">
                        {hint}
                    </span>
                </span>
                <button
                    type="submit"
                    className="ask-float__send"
                    aria-label={pending && !value.trim() ? `Ask: ${pending}` : 'Ask'}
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
