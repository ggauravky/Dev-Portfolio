// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The assistant's entry on every page: a pill at the bottom centre. The chat
// panel grows out of it and folds back into it (ChatSurface.css), so its size
// and place are shared through --ask-w and --ask-h.
import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { openChat, prefetchChat } from './chatEvents'
import { pillHidden, pillLabel } from './pillLabel'
import './ask-pill.css'

const PHONE = '(max-width: 767px)'
const STEP = 8

/** On phones the pill steps aside while the visitor reads on, and returns when they scroll back. */
function useAside(pathname: string) {
    const [aside, setAside] = useState(false)
    useEffect(() => {
        setAside(false)
        const phone = window.matchMedia(PHONE)
        let last = window.scrollY
        const onScroll = () => {
            const y = window.scrollY
            if (Math.abs(y - last) < STEP) return
            const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 80
            setAside(phone.matches && y > last && y > 200 && !atEnd)
            last = y
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [pathname])
    return aside
}

export default function AskPill({ open, loading }: { open: boolean; loading: boolean }) {
    const { pathname } = useLocation()
    const aside = useAside(pathname)
    if (pillHidden(pathname)) return null
    return (
        <aside className="ask-pill" data-aside={(aside && !open) || undefined} aria-label="Assistant">
            <button type="button" aria-haspopup="dialog" aria-expanded={open} tabIndex={open ? -1 : undefined} onClick={() => openChat()} onPointerEnter={prefetchChat} onPointerDown={prefetchChat} onFocus={prefetchChat} aria-busy={loading || undefined}>
                <MessageCircle aria-hidden="true" />
                <span>{loading ? 'Opening…' : pillLabel(pathname)}</span>
            </button>
        </aside>
    )
}
