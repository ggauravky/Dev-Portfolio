// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// "Ask about this" (D-156): opens the site assistant about one project,
// article or service, on its start screen with questions about that thing.
// Small and eager (the chat itself stays a lazy chunk, fetched on intent).
// - inline: under a case study's or an article's lede ("Ask about this project");
// - row: the quiet action at the end of a Projects row ("Ask"), shown on
//   hover or focus with a fine pointer and always on touch.

import PropTypes from 'prop-types'
import { MessageCircle } from 'lucide-react'
import { CHAT_ENABLED, openChat, prefetchChat } from './chatEvents'
import '../ui/ui.css'

const NOUN = { project: 'project', article: 'article', service: 'service' }

function AskAbout({ path, label, kind = 'project', variant = 'inline', className = '' }) {
    if (!CHAT_ENABLED) return null
    const row = variant === 'row'
    return (
        <button
            type="button"
            className={`ask-about ask-about--${variant}${className ? ` ${className}` : ''}`}
            aria-label={row ? `Ask the assistant about ${label}` : undefined}
            onPointerEnter={prefetchChat}
            onFocus={prefetchChat}
            onClick={() => openChat(undefined, { context: { path, label, kind } })}
        >
            <MessageCircle className="ask-about__icon" size={row ? 16 : 15} strokeWidth={1.5} aria-hidden="true" />
            <span className="ask-about__label">{row ? 'Ask' : `Ask about this ${NOUN[kind] || 'page'}`}</span>
        </button>
    )
}

AskAbout.propTypes = {
    path: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    kind: PropTypes.oneOf(['project', 'article', 'service']),
    variant: PropTypes.oneOf(['inline', 'row']),
    className: PropTypes.string,
}

export default AskAbout
