// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The pill and the panel, and whether the panel is open. This state is kept out
// of App on purpose: there, every open and close drew the whole page again (D-231).
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import toast from 'react-hot-toast'
import Optional from '../Optional'
import { CHAT_ENABLED, OPEN_CHAT_EVENT, loadChatSurface } from './chatEvents'

const AskPill = lazy(() => import('./AskPill'))

type Context = { path: string; label: string; kind: string }
type SurfaceProps = { open: boolean; question: string; context: Context | null; opened: number; onClose: () => void; returnFocusTo: HTMLElement | null }
type ChatState = Omit<SurfaceProps, 'onClose' | 'returnFocusTo'> & { opener: HTMLElement | null }

const CLOSED: ChatState = { open: false, question: '', context: null, opened: 0, opener: null }

export default function ChatHost() {
    // The pill waits until the page has settled: it is never part of the first paint.
    const [pill, setPill] = useState(false)
    useEffect(() => {
        if (!CHAT_ENABLED) return undefined
        const show = () => setPill(true)
        if (!window.requestIdleCallback) {
            const timer = window.setTimeout(show, 1200)
            return () => window.clearTimeout(timer)
        }
        const idle = window.requestIdleCallback(show, { timeout: 2500 })
        return () => window.cancelIdleCallback(idle)
    }, [])

    const [chat, setChat] = useState(CLOSED)
    const [Surface, setSurface] = useState<ComponentType<SurfaceProps> | null>(null)
    const loading = useRef(false)
    useEffect(() => {
        const onOpen = (event: Event) => {
            const detail = (event as CustomEvent<{ question?: string; context?: Context | null }>).detail
            setChat({
                open: true,
                question: detail?.question || '',
                context: detail?.context || null,
                // Each open is new: the chat re-reads its context even if it was already open.
                opened: Date.now(),
                opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
            })
            if (loading.current) return
            loading.current = true
            // The panel's code loads on intent. If it can't, say so and let the next press try again.
            loadChatSurface().then((module) => setSurface(() => module.default as unknown as ComponentType<SurfaceProps>)).catch(() => {
                loading.current = false
                setChat(CLOSED)
                toast.error(navigator.onLine === false ? 'You’re offline. The assistant opens when you’re back.' : 'The assistant couldn’t load. Reload the page and try again.')
            })
        }
        window.addEventListener(OPEN_CHAT_EVENT, onOpen)
        return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen)
    }, [])
    const close = useCallback(() => setChat((current) => ({ ...current, open: false, question: '' })), [])

    return (
        <>
            {pill ? <Optional><Suspense fallback={null}><AskPill open={chat.open} loading={chat.open && !Surface} /></Suspense></Optional> : null}
            {Surface ? <Surface open={chat.open} question={chat.question} context={chat.context} opened={chat.opened} onClose={close} returnFocusTo={chat.opener} /> : null}
        </>
    )
}
