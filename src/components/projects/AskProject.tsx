// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from '../chat/chatEvents'

/** Opens the assistant on this project. Beside the row's link, never inside it. */
export default function AskProject({ slug, title }: { slug: string; title: string }) {
    if (!CHAT_ENABLED) return null
    return (
        <button
            type="button"
            className="pr-ask"
            aria-label={`Ask the assistant about ${title}`}
            onPointerEnter={prefetchChat}
            onFocus={prefetchChat}
            onClick={() => openChat(undefined, { context: { path: `/projects/${slug}`, label: title, kind: 'project' } })}
        >
            <MessageCircle aria-hidden="true" />Ask
        </button>
    )
}
