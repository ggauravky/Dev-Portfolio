// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The floating Ask pill (D-141): the site assistant's entry, bottom centre on
// every width. It opens the existing chat (openChat), never the search palette,
// and renders nothing when the chat is switched off (CHAT_ENABLED).
// - Fine pointers: a real field. Enter or the lime arrow opens the chat with
//   the question, which the chat sends at once; an empty field just opens it.
// - Touch: one button that opens the chat, whose own composer owns the
//   keyboard, so no fixed field ever sits under a phone keyboard.
//
// It steps aside (slides down and fades; transform/opacity only):
// - when a page action row or the footer reaches the band it floats over
//   (an IntersectionObserver whose root is clipped to that band);
// - when an overlay is open (the chat, the menu, any aria-modal dialog);
// - when a text field elsewhere on the page has focus (the keyboard is up).
// While its own field has focus it stays put, unless an overlay opens.
// Anti-flicker: it hides at once and returns only after the way has been
// clear for SHOW_DELAY, so scrolling past an action row is one hide and one
// return. Nothing runs per scroll event; the observer does the work.

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'

// Elements the pill must never cover. Pages can opt in with data-bottom-clear.
const OBSTACLES = '.home-hero__actions, .home-contact__actions, .home-more, .pg-actions, .case-actions, .nf-more, .colophon, [data-bottom-clear]'
// The band, from the bottom edge, that the pill and its margin occupy.
const BAND = 88
const SHOW_DELAY = 220
const PLACEHOLDER = 'Ask anything about Gaurav...'
const TEXT_ENTRY = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, select, [contenteditable="true"]'
const FINE_QUERY = '(hover: hover) and (pointer: fine)'

const overlayOpen = () => {
    const root = document.documentElement
    return root.classList.contains('chat-open')
        || 'navOpen' in root.dataset
        || Boolean(document.querySelector('[aria-modal="true"]'))
}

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
    // Starts hidden and enters once the first measurement says the way is
    // clear, so it never flashes over a hero button on load.
    const [hidden, setHidden] = useState(true)
    // Hidden because of an overlay only: it stays focusable then, so a
    // closing chat can hand focus back to it.
    const [inert, setInert] = useState(true)
    const [value, setValue] = useState('')
    const rootRef = useRef(null)

    useEffect(() => {
        if (!CHAT_ENABLED) return undefined
        if (!('IntersectionObserver' in window)) {
            setHidden(false)
            setInert(false)
            return undefined
        }
        const blocked = new Set()
        const observed = new WeakSet()
        let io = null
        let showTimer = 0
        let scanFrame = 0
        let resizeFrame = 0
        let typing = false
        let measured = false
        // Local mirror of the rendered state, so repeated calls are idempotent
        // and a stream of DOM changes can't keep postponing the return.
        let shownHidden = true
        let showPending = false

        const ownFocus = () => Boolean(rootRef.current?.contains(document.activeElement))

        const apply = () => {
            if (!measured) return
            const overlay = overlayOpen()
            const obstructed = !ownFocus() && (blocked.size > 0 || typing)
            if (overlay || obstructed) {
                window.clearTimeout(showTimer)
                showPending = false
                shownHidden = true
                setHidden(true)
                setInert(obstructed)
                return
            }
            if (!shownHidden || showPending) return
            showPending = true
            showTimer = window.setTimeout(() => {
                showPending = false
                shownHidden = false
                setHidden(false)
                setInert(false)
            }, SHOW_DELAY)
        }

        const observeAll = () => {
            document.querySelectorAll(OBSTACLES).forEach((el) => {
                if (observed.has(el)) return
                observed.add(el)
                io.observe(el)
            })
        }

        const scan = () => {
            scanFrame = 0
            if (!io) return
            for (const el of blocked) if (!el.isConnected) blocked.delete(el)
            observeAll()
            apply()
        }
        const scheduleScan = () => {
            if (!scanFrame) scanFrame = requestAnimationFrame(scan)
        }

        const build = () => {
            io?.disconnect()
            blocked.clear()
            const top = Math.max(0, window.innerHeight - BAND)
            io = new IntersectionObserver((entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) blocked.add(entry.target)
                    else blocked.delete(entry.target)
                }
                measured = true
                apply()
            }, { rootMargin: `-${top}px 0px 0px 0px` })
            // A fresh observer: observe everything again.
            document.querySelectorAll(OBSTACLES).forEach((el) => {
                observed.add(el)
                io.observe(el)
            })
            // No obstacle on the page at all: the observer never calls back.
            if (!document.querySelector(OBSTACLES)) {
                measured = true
                apply()
            }
        }

        const onFocusIn = (event) => {
            typing = isPageTextField(event.target)
            apply()
        }
        const onFocusOut = () => {
            window.setTimeout(() => {
                typing = isPageTextField(document.activeElement)
                apply()
            }, 0)
        }

        let lastHeight = window.innerHeight
        const onResize = () => {
            if (resizeFrame) return
            resizeFrame = requestAnimationFrame(() => {
                resizeFrame = 0
                // Mobile browsers resize as their toolbars slide; only rebuild
                // when the height really changed.
                if (Math.abs(window.innerHeight - lastHeight) < 2) return
                lastHeight = window.innerHeight
                build()
            })
        }

        build()
        const mo = new MutationObserver(scheduleScan)
        mo.observe(document.body, { childList: true, subtree: true })
        const rootMo = new MutationObserver(apply)
        rootMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-nav-open'] })
        document.addEventListener('focusin', onFocusIn)
        document.addEventListener('focusout', onFocusOut)
        window.addEventListener('resize', onResize, { passive: true })

        return () => {
            io?.disconnect()
            mo.disconnect()
            rootMo.disconnect()
            cancelAnimationFrame(scanFrame)
            cancelAnimationFrame(resizeFrame)
            window.clearTimeout(showTimer)
            document.removeEventListener('focusin', onFocusIn)
            document.removeEventListener('focusout', onFocusOut)
            window.removeEventListener('resize', onResize)
        }
    }, [])

    if (!CHAT_ENABLED) return null

    const off = hidden && inert
    const ask = () => {
        const question = value.trim()
        setValue('')
        openChat(question || undefined)
    }

    return (
        <div ref={rootRef} className="ask-float" data-hidden={hidden ? '' : undefined}>
            {fine ? (
                <form
                    className="ask-float__pill"
                    onSubmit={(event) => {
                        event.preventDefault()
                        ask()
                    }}
                >
                    <MessageCircle className="ask-float__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                    <input
                        className="ask-float__input"
                        type="text"
                        name="question"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        onFocus={prefetchChat}
                        onPointerEnter={prefetchChat}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') event.currentTarget.blur()
                        }}
                        placeholder={PLACEHOLDER}
                        aria-label="Ask anything about Gaurav"
                        autoComplete="off"
                        enterKeyHint="send"
                        tabIndex={off ? -1 : undefined}
                    />
                    <button
                        type="submit"
                        className="ask-float__send"
                        aria-label="Ask"
                        onPointerEnter={prefetchChat}
                        tabIndex={off ? -1 : undefined}
                    >
                        <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                </form>
            ) : (
                <button
                    type="button"
                    className="ask-float__pill"
                    onClick={() => openChat()}
                    onTouchStart={prefetchChat}
                    onFocus={prefetchChat}
                    aria-haspopup="dialog"
                    tabIndex={off ? -1 : undefined}
                    aria-hidden={off ? 'true' : undefined}
                >
                    <MessageCircle className="ask-float__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                    <span className="ask-float__placeholder">{PLACEHOLDER}</span>
                    <span className="ask-float__send" aria-hidden="true">
                        <ArrowUp size={16} strokeWidth={2} />
                    </span>
                </button>
            )}
        </div>
    )
}

export default FloatingAsk
