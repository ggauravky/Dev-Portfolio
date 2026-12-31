// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The assistant's button inside a page. While it is on screen the pill at the
// bottom steps aside, so the same words never stand there twice (D-255).
import { useEffect, useRef } from 'react'
import { MessageCircle } from 'lucide-react'
import Button from '../controls/Button'
import { openChat } from './chatEvents'

type Props = { path: string; label: string; kind: 'project' | 'article'; children: string }

export default function AskButton({ path, label, kind, children }: Props) {
    const button = useRef<HTMLButtonElement>(null)
    useEffect(() => {
        if (!button.current) return undefined
        const root = document.documentElement
        // Under the navbar (60px) it can't be seen.
        const observer = new IntersectionObserver(([entry]) => root.classList.toggle('pill-away', entry.isIntersecting), { rootMargin: '-60px 0px 0px' })
        observer.observe(button.current)
        return () => {
            observer.disconnect()
            root.classList.remove('pill-away')
        }
    }, [path])
    return <Button ref={button} icon={MessageCircle} onClick={() => openChat(undefined, { context: { path, label, kind } })}>{children}</Button>
}
