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
// - Its states (D-155, D-183): a silver dual pulse at rest, a brighter surface and a light
//   that follows the pointer on hover, a still accent outline on focus and
//   while typing, a lime disc once words are typed, and on send a quick lap
//   of light while the chat grows out of the pill (never delayed by it).
//
// It stays visible while scrolling and over the footer: pages reserve room
// for it instead (--dock-space). It hides only when it would conflict:
// - an overlay is open (the chat, the mobile drawer, any aria-modal dialog);
// - on touch screens, a text field elsewhere on the page has focus, so the
//   keyboard belongs to that field.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'
import { DURATION, EASE_CSS, EASE_ENTER_CSS, EASE_EXIT_CSS, MOTION, prefersReducedMotion } from '../../lib/motion'
import { useAmbient } from '../../lib/ambient'
import { refreshFloats, registerFloat } from '../../lib/floatInsets'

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

// Submit (D-155): one quick lap of light around the hairline, and the disc
// compresses. Both run alongside openChat, never before it.
const SWEEP_KEYFRAMES = [
    { offsetDistance: '0%', opacity: 0 },
    { opacity: 1, offset: 0.2 },
    { offsetDistance: '100%', opacity: 0 },
]
const PRESS_KEYFRAMES = [
    { transform: 'scale(1)' },
    { transform: 'scale(0.9)', offset: 0.3 },
    { transform: 'scale(1)' },
]
// Back from the chat: the arrow rises into place, as if it came home.
const RETURN_KEYFRAMES = [
    { transform: 'translate3d(0, 10px, 0)', opacity: 0 },
    { transform: 'translate3d(0, 0, 0)', opacity: 1 },
]

const isPageTextField = (el) => el instanceof Element
    && el.matches(TEXT_ENTRY)
    && !el.closest('[aria-modal="true"], .ask-float')

// The field grows from one line to three (D-157), then scrolls inside.
const MAX_LINES = 3
const DRAFT_KEY = 'ask-float-draft'
function readDraft() {
    try { return window.sessionStorage.getItem(DRAFT_KEY) || '' } catch { return '' }
}
function writeDraft(text) {
    try {
        if (text) window.sessionStorage.setItem(DRAFT_KEY, text)
        else window.sessionStorage.removeItem(DRAFT_KEY)
    } catch { /* storage off: the draft just isn't kept */ }
}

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
    // The draft survives a reload or a route change in this tab (never sent anywhere).
    const [value, setValue] = useState(readDraft)
    const [focused, setFocused] = useState(false)
    const [composing, setComposing] = useState(false)
    const rootRef = useRef(null)
    const inputRef = useRef(null)
    const measureRef = useRef(null)
    const shiftEnterRef = useRef(false)
    const arrowRef = useRef(null)
    const hintRef = useRef(null)
    const hoverRef = useRef(false)
    const composeEndRef = useRef(0)
    const submitRef = useRef(0)
    const enteringRef = useRef(false)
    const sendRef = useRef(null)
    const sweepRef = useRef(null)
    const lightRef = useRef(null)
    const lightFrame = useRef(0)
    const returningRef = useRef(false)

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
    // The pulse pauses offscreen and in a hidden tab (D-148).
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

    // Its room at the end of every page follows its real resting size (D-178):
    // the one-line pill (its min-height), never the grown field; while it is
    // hidden or riding the keyboard the last reservation stands.
    useEffect(() => {
        const root = rootRef.current
        if (!CHAT_ENABLED || !root) return undefined
        return registerFloat(root, {
            edge: 'bottom',
            gap: 16,
            resting: (el) => {
                const pill = el.querySelector('.ask-float__pill')
                return parseFloat(getComputedStyle(pill || el).minHeight) || el.offsetHeight
            },
            held: (el) => el.hasAttribute('data-hidden') || el.hasAttribute('data-kb'),
        })
    }, [])
    useEffect(() => { if (!hidden) refreshFloats() }, [hidden])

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

    // Back from the chat after a send: the arrow settles in and one sweep
    // runs, once the pill is visible again.
    useEffect(() => {
        if (hidden || !returningRef.current) return
        returningRef.current = false
        if (prefersReducedMotion()) return
        const arrow = arrowRef.current
        if (arrow && typeof arrow.animate === 'function') {
            arrow.getAnimations().forEach((a) => a.cancel())
            arrow.animate(RETURN_KEYFRAMES, { duration: MOTION.pageIn, easing: EASE_ENTER_CSS, delay: DURATION.fast })
        }
    }, [hidden])

    useEffect(() => () => cancelAnimationFrame(lightFrame.current), [])

    // ── The growing field (D-157) ──
    // A hidden mirror with the field's width and type measures the text, so
    // the field's own height only ever moves from its current value to the
    // new one (a CSS transition), never through 'auto'. One line keeps the
    // pill's 48px; up to three lines it grows upward; past that it scrolls.
    const fit = useCallback(() => {
        const el = inputRef.current
        const mirror = measureRef.current
        const pill = el?.closest('.ask-float__pill')
        if (!el || !mirror || !pill) return
        mirror.textContent = `${el.value}​` // a trailing newline still counts as a line
        const style = getComputedStyle(el)
        const lh = parseFloat(style.lineHeight) || 20
        const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
        const lines = Math.max(1, Math.round((mirror.offsetHeight - pad) / lh))
        const shown = Math.min(lines, MAX_LINES)
        el.style.height = `${shown * lh + pad}px`
        el.toggleAttribute('data-scroll', lines > MAX_LINES)
        pill.dataset.lines = String(shown)
    }, [])
    useLayoutEffect(() => { fit() }, [value, fit])
    useEffect(() => { writeDraft(value) }, [value])
    // A new width (rotation, resize, a keyboard) can rewrap the text.
    useEffect(() => {
        const field = inputRef.current?.parentElement
        if (!field || typeof ResizeObserver !== 'function') return undefined
        let width = field.clientWidth
        const ro = new ResizeObserver(() => {
            if (field.clientWidth === width) return
            width = field.clientWidth
            fit()
        })
        ro.observe(field)
        return () => ro.disconnect()
    }, [fit])
    // Enter sends and Shift+Enter breaks the line. Phone keyboards often
    // report Enter only as the line break it inserts (keyCode 229), so the
    // line break itself is caught too; a paste keeps its own newlines.
    useEffect(() => {
        const el = inputRef.current
        if (!el) return undefined
        const onBeforeInput = (event) => {
            if (event.inputType !== 'insertLineBreak' && event.inputType !== 'insertParagraph') return
            if (shiftEnterRef.current) { shiftEnterRef.current = false; return }
            event.preventDefault()
            if (event.isComposing || performance.now() - composeEndRef.current < COMPOSE_GRACE) return
            el.form?.requestSubmit?.()
        }
        el.addEventListener('beforeinput', onBeforeInput)
        return () => el.removeEventListener('beforeinput', onBeforeInput)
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
        if (!prefersReducedMotion()) {
            // Restart cleanly if a previous send is still playing.
            const play = (el, frames, options) => {
                if (!el || typeof el.animate !== 'function') return
                el.getAnimations().forEach((a) => a.cancel())
                el.animate(frames, options)
            }
            play(arrowRef.current, SEND_KEYFRAMES, { duration: DURATION.slow, easing: EASE_CSS })
            play(sendRef.current, PRESS_KEYFRAMES, { duration: DURATION.base, easing: EASE_CSS })
            play(sweepRef.current, SWEEP_KEYFRAMES, { duration: DURATION.slow, easing: EASE_EXIT_CSS })
        }
        returningRef.current = true
        // On touch, drop the keyboard first; the chat's own composer takes over,
        // and closing the chat must not pop this field's keyboard back up.
        if (!fine) inputRef.current?.blur()
        openChat(question || undefined)
    }

    // The surface light follows the pointer along the pill (transform only,
    // one write per frame).
    const moveLight = (event) => {
        if (event.pointerType === 'mouse' ? !fine : event.type !== 'pointerdown') return
        const { clientX, currentTarget } = event
        if (lightFrame.current) return
        lightFrame.current = requestAnimationFrame(() => {
            lightFrame.current = 0
            const light = lightRef.current
            if (!light) return
            const x = clientX - currentTarget.getBoundingClientRect().left
            light.style.transform = `translate3d(${Math.round(x)}px, 0, 0)`
        })
    }

    return (
        <div ref={rootRef} className="ask-float" data-hidden={hidden ? '' : undefined}>
            <form
                className="ask-float__pill"
                data-state={value.trim() ? 'filled' : 'empty'}
                onSubmit={(event) => {
                    event.preventDefault()
                    ask()
                }}
                onPointerEnter={(event) => { if (event.pointerType === 'mouse') hoverRef.current = true }}
                onPointerLeave={() => { hoverRef.current = false }}
                onPointerMove={moveLight}
                onPointerDown={moveLight}
            >
                <span className="ask-float__surface" aria-hidden="true">
                    <span ref={lightRef} className="ask-float__light" />
                </span>
                {/* The border ring (D-155): the focus outline and the submit sweep,
                    on the 1px ring. The idle silver dual pulse (D-183) sits on
                    the top and bottom edges. */}
                <span className="ask-float__beam" aria-hidden="true">
                    <span ref={sweepRef} className="ask-float__sweep" />
                </span>
                <span className="ask-float__pulse" aria-hidden="true" />
                <MessageCircle className="ask-float__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                <span className="ask-float__field">
                    <textarea
                        ref={inputRef}
                        className="ask-float__input"
                        rows={1}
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
                            if (event.key !== 'Enter') return
                            // Enter that commits an IME composition is not a send.
                            if (event.nativeEvent.isComposing || event.keyCode === 229) return
                            // Shift+Enter: a new line (the line break goes through).
                            if (event.shiftKey) { shiftEnterRef.current = true; return }
                            event.preventDefault()
                            // Safari sends Enter right after an IME commit.
                            if (performance.now() - composeEndRef.current < COMPOSE_GRACE) return
                            event.currentTarget.form?.requestSubmit?.()
                        }}
                        placeholder={ASK_PLACEHOLDER}
                        aria-label="Ask anything about Gaurav"
                        autoComplete="off"
                        enterKeyHint="send"
                        maxLength={500}
                        tabIndex={off ? -1 : undefined}
                    />
                    {/* Measures the text for the field's height (D-157). */}
                    <span ref={measureRef} className="ask-float__measure" aria-hidden="true" />
                    {/* The suggestion layer: never the field's value, never read out. */}
                    <span ref={hintRef} className="ask-float__hint" data-show={showHint ? '' : undefined} aria-hidden="true">
                        {hint}
                    </span>
                </span>
                <button
                    ref={sendRef}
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
