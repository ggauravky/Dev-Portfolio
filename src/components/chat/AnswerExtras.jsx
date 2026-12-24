// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What stands under a finished answer (D-237): short previews of the projects
// or services it is about, the useful next step, and the small tools (copy,
// ask again, helpful or not). Everything comes from the server's records
// (lib/chat/enrich.js); links go through safeHref like the answer's own.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { ArrowUpRight, CalendarCheck, FileText, FolderOpen, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import EmailAction from '../controls/EmailAction'
import { safeHref } from './answerFormat'
import { sendVote } from './chatStream'

/** A link in the chat: a page of the site takes the chat's place, the rest opens in a new tab. */
function ChatLink({ url, className, onNavigate, children }) {
    const link = safeHref(url)
    if (!link) return null
    if (link.internal) return <Link to={link.href} replace className={className} onClick={onNavigate}>{children}</Link>
    return (
        <a href={link.href} className={className} target="_blank" rel="noopener noreferrer">
            {children}<span className="sr-only"> (opens in a new tab)</span>
        </a>
    )
}
ChatLink.propTypes = { url: PropTypes.string.isRequired, className: PropTypes.string, onNavigate: PropTypes.func.isRequired, children: PropTypes.node }

export function AnswerCards({ cards, onNavigate }) {
    return (
        <ul className="chat-cards" aria-label="Mentioned in this answer">
            {cards.map((card) => (
                <li key={card.url}>
                    <ChatLink url={card.url} className="chat-card" onNavigate={onNavigate}>
                        <span className="chat-card__text">
                            <span className="chat-card__title">{card.title}</span>
                            <span className="chat-card__line">{card.line}</span>
                        </span>
                        <span className="chat-card__open">Open</span>
                    </ChatLink>
                </li>
            ))}
        </ul>
    )
}
AnswerCards.propTypes = { cards: PropTypes.array.isRequired, onNavigate: PropTypes.func.isRequired }

const ICONS = { book: CalendarCheck, project: FolderOpen, github: ArrowUpRight, resume: FileText }

export function AnswerActions({ actions, onNavigate }) {
    return (
        <ul className="chat-actions" aria-label="Next steps">
            {actions.map(({ kind, label, url }) => {
                const Icon = ICONS[kind]
                return (
                    <li key={kind}>
                        {kind === 'email' ? <EmailAction linkClassName="chat-link" /> : (
                            <ChatLink url={url} className={`ds-button ds-button--${kind === 'book' ? 'solid' : 'outline'}`} onNavigate={onNavigate}>
                                {Icon ? <Icon aria-hidden="true" /> : null}{label}
                            </ChatLink>
                        )}
                    </li>
                )
            })}
        </ul>
    )
}
AnswerActions.propTypes = { actions: PropTypes.array.isRequired, onNavigate: PropTypes.func.isRequired }

/** Ask the same question again (the last answer only), and helpful or not. */
export function AnswerTools({ turn, onRetry, onVote }) {
    const [failed, setFailed] = useState(false)
    const vote = async (value) => {
        const before = turn.vote || 0
        const next = before === value ? 0 : value
        setFailed(false)
        onVote(turn.id, next)
        if (!await sendVote({ sessionId: turn.session, turn: turn.sid, vote: next })) {
            onVote(turn.id, before)
            setFailed(true)
        }
    }
    const tool = (label, Icon, props) => (
        <button type="button" className="ds-icon-button chat-tool" aria-label={label} title={label} {...props}><Icon aria-hidden="true" /></button>
    )
    return (
        <>
            {onRetry ? tool('Ask again', RotateCcw, { onClick: () => onRetry(turn) }) : null}
            {turn.sid && turn.session ? (
                <>
                    {tool('Helpful', ThumbsUp, { 'aria-pressed': turn.vote === 1, onClick: () => vote(1) })}
                    {tool('Not helpful', ThumbsDown, { 'aria-pressed': turn.vote === -1, onClick: () => vote(-1) })}
                </>
            ) : null}
            <span className="chat-tools__note" role="status">{failed ? 'Couldn’t save that. Try again.' : ''}</span>
        </>
    )
}
AnswerTools.propTypes = { turn: PropTypes.object.isRequired, onRetry: PropTypes.func, onVote: PropTypes.func.isRequired }
