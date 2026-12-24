// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The chat state of the site (P-chat-2, D-104, redesigned in D-114). Opening
// it wipes an ink-raised panel up from the dock (the route wipe in reverse),
// the chrome and dock recede, and the page underneath becomes inert.
// Start screen: one question in Newsreader, the ask box in the middle,
// suggested questions under it. After the first question the ask box glides
// to the bottom and the conversation reads as flowing text: the visitor's
// question as a quiet bubble, the answer as plain text with small source
// chips, then "Ask next". Lazy chunk: nothing here loads until the visitor
// shows intent. Motion moments: the wipe, the ask box's glide, the caret.

import { Suspense, lazy, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { DURATION, prefersReducedMotion } from '../../lib/motion'
import CopyButton from '../controls/CopyButton'
import EmailAction from '../controls/EmailAction'
import { HOME_STARTERS } from './starters'
import { contextFor, headingFor, startersFor } from './chatContext'
import { streamChat, wakeAssistant } from './chatStream'
import { useOnline, useSlow } from '../../hooks/useConnection'
import { clearThread, fromServer, getSessionId, interrupted, newerQuota, onQuotaChange, readDraft, readQuota, readThread, resetSession, writeDraft, writeQuota, writeThread } from './chatStore'
import { answerPlainText, linkEntities, parseAnswer, safeHref } from './answerFormat'
import { AnswerActions, AnswerCards, AnswerTools } from './AnswerExtras'
import { SITE_URL } from '../../lib/seo'
import { isSecretCode } from '../../lib/easterEggs/secret'

// The hidden letter (D-165) loads with its words and styles only when asked for.
const SecretLetter = lazy(() => import('./SecretLetter'))
// cssCodeSplit is off (D-046), so a plain import would put this CSS in the one
// render-blocking stylesheet on every page. It ships with this lazy chunk instead.
import { MessageCircle } from 'lucide-react'
import { pillHidden, pillLabel } from './pillLabel'
import chatCss from './ChatSurface.css?inline'

if (typeof document !== 'undefined' && !document.getElementById('chat-surface-css')) {
    const style = document.createElement('style')
    style.id = 'chat-surface-css'
    style.textContent = chatCss
    document.head.appendChild(style)
}

const MAX_CHARS = 500
const COUNTER_FROM = 400

const newId = () => Math.random().toString(36).slice(2, 10)

const timeFormat = (iso) => {
    try {
        return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
    } catch {
        return 'in a few minutes'
    }
}

const ERRORS = {
    TOO_LONG: `That’s too long. Keep it to ${MAX_CHARS} characters.`,
    EMPTY_QUESTION: 'Type a question first.',
    OFFLINE: 'You’re offline, so this question wasn’t answered. It stays here until you’re back.',
    NETWORK: 'The assistant couldn’t be reached. Check your connection.',
    TIMEOUT: 'The assistant stopped answering. Your question is still here.',
    ASLEEP: 'The assistant didn’t wake up in time. Your question is still here.',
    DEFAULT: 'Something went wrong on the assistant’s side. Your question is still here.',
    BUSY: 'Still answering your previous question (maybe in another tab).',
    VERIFY_FAILED: 'We couldn’t verify your request.',
    VERIFY_UNAVAILABLE: 'Verification is unavailable for the moment.',
    UNAVAILABLE: 'The assistant is unavailable for the moment.',
    ORIGIN: 'The assistant isn’t set up for this address yet.',
}

/** Map a failed request to an ERRORS key: a known code (chatStream.js), or the default. */
function errorCode(error) {
    if (error?.code && ERRORS[error.code]) return error.code
    return 'DEFAULT'
}

// in → open and out → closed when the wipe ends (or its fail-safe timer fires).
const SETTLED = { in: 'open', out: 'closed' }

/**
 * A source marker: a small superscript linking to the cited page once the
 * answer is done; while it streams, just the number; a number the server
 * didn't confirm is hidden (D-113).
 */
function Cite({ n, citations, settled, onNavigate }) {
    const source = citations?.[n]
    if (!source) return settled ? null : <sup className="chat-cite">{n}</sup>
    const link = safeHref(source.url)
    const label = `Source ${n}: ${source.title}`
    if (!link) return <sup className="chat-cite" title={source.title}>{n}</sup>
    return (
        <sup className="chat-cite">
            {link.internal
                ? <Link to={link.href} replace className="chat-link" aria-label={label} title={source.title} onClick={onNavigate}>{n}</Link>
                : <a href={link.href} className="chat-link" aria-label={`${label} (opens in a new tab)`} title={source.title} target="_blank" rel="noopener noreferrer">{n}</a>}
        </sup>
    )
}

Cite.propTypes = { n: PropTypes.number.isRequired, citations: PropTypes.object, settled: PropTypes.bool, onNavigate: PropTypes.func.isRequired }

function Inline({ parts, onNavigate, citations, settled }) {
    return parts.map((part, i) => {
        if (part.t === 'cite') return <Cite key={i} n={part.n} citations={citations} settled={settled} onNavigate={onNavigate} />
        if (part.t === 'strong') return <strong key={i} className="chat-strong">{part.v}</strong>
        if (part.t === 'link') {
            // A bold name stays bold when it becomes a link.
            const label = part.strong ? <strong className="chat-strong">{part.v}</strong> : part.v
            return part.internal
                ? <Link key={i} to={part.href} replace className="chat-link" onClick={onNavigate}>{label}</Link>
                : part.plain && part.href === `mailto:${part.v}`
                    ? <EmailAction key={i} email={part.v} linkClassName="chat-link" />
                : part.plain
                    ? <a key={i} href={part.href} className="chat-link">{part.v}</a>
                    : <a key={i} href={part.href} className="chat-link" target="_blank" rel="noopener noreferrer">{label}</a>
        }
        return part.v
    })
}

/** Paragraphs, lists, headings, tables, bold names and safe links (answerFormat.js); no innerHTML. */
function AnswerText({ text, onNavigate, citations, settled, entities }) {
    const blocks = useMemo(() => linkEntities(parseAnswer(text), entities), [text, entities])
    const inline = (parts) => <Inline parts={parts} onNavigate={onNavigate} citations={citations} settled={settled} />
    return blocks.map((block, i) => {
        if (block.type === 'p') return <p key={i}>{inline(block.inline)}</p>
        if (block.type === 'heading') {
            const Heading = block.level >= 4 ? 'h5' : 'h4'
            return <Heading key={i} className="chat-h">{inline(block.inline)}</Heading>
        }
        if (block.type === 'table') {
            return (
                <div key={i} className="chat-table-wrap" role="region" aria-label="Table" tabIndex={0}>
                    <table className="chat-table">
                        <thead><tr>{block.head.map((cell, j) => <th key={j} scope="col">{inline(cell)}</th>)}</tr></thead>
                        <tbody>
                            {block.rows.map((row, r) => (
                                <tr key={r}>{row.map((cell, j) => (j === 0
                                    ? <th key={j} scope="row">{inline(cell)}</th>
                                    : <td key={j}>{inline(cell)}</td>))}</tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )
        }
        const List = block.type === 'ol' ? 'ol' : 'ul'
        return (
            <List key={i}>
                {block.items.map((item, j) => <li key={j}>{inline(item)}</li>)}
            </List>
        )
    })
}

/**
 * Text arrives in bursts (a model's tokens, or a whole FAQ answer at once).
 * Reveal it at an even pace instead: each frame shows a share of what is left,
 * so it catches up within about a third of a second and never lags far behind.
 * Turns restored from storage, and reduced motion, show everything at once.
 */
function useSmoothText(text, live) {
    const [shown, setShown] = useState(live ? 0 : text.length)
    const shownRef = useRef(shown)
    useEffect(() => {
        if (prefersReducedMotion() || shownRef.current >= text.length) {
            shownRef.current = text.length
            setShown(text.length)
            return undefined
        }
        let frame = 0
        const step = () => {
            const left = text.length - shownRef.current
            if (left <= 0) return
            shownRef.current += Math.max(2, Math.ceil(left / 18))
            setShown(Math.min(shownRef.current, text.length))
            frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
        return () => cancelAnimationFrame(frame)
    }, [text])
    if (shown >= text.length) return { visible: text, done: true }
    // Cut on a word boundary so half-words don't flicker.
    const cut = text.slice(0, shown)
    return { visible: cut.replace(/\S*$/, '') || cut, done: false }
}

const LIMIT_NOTES = {
    window: 'That’s the limit for a short burst of questions.',
    day: 'That’s today’s limit of questions for this chat.',
}

const CUT_NOTES = {
    length: 'This answer reached its length limit, so it may be incomplete.',
    connection: 'The connection dropped before this answer was finished.',
    interrupted: 'This answer stopped halfway.',
}

/**
 * What the wait is, as it gets longer. "Waking up" only while the assistant has
 * not answered at all yet (wakeAssistant); after that, a slow answer is just slow.
 */
// Answers that are written, checked and only then shown say so (D-237).
const PREPARING = {
    compare: 'Comparing them, then checking each fact',
    evaluate: 'Weighing the evidence, then checking it',
    interview: 'Preparing questions from his work',
    summary: 'Reading back through this chat',
}

function WaitingNote({ waking, step, onCancel }) {
    const slow = useSlow(true, waking ? 3000 : undefined)
    const verySlow = useSlow(true, 15000)
    const text = slow && waking
        ? 'Waking up the assistant. This can take about a minute.'
        : verySlow ? 'This is taking longer than usual.'
            : PREPARING[step] || (slow ? 'Still working on it.' : 'Looking through Gaurav’s site')
    return (
        <span className="chat-wait">
            <span role="status">{text}</span>
            {slow ? <button type="button" className="chat-inline-btn" onClick={onCancel}>Cancel</button> : null}
        </span>
    )
}

WaitingNote.propTypes = { waking: PropTypes.bool, step: PropTypes.string, onCancel: PropTypes.func.isRequired }

/** The answer itself, or the note that replaces it (rate limit, error). */
function TurnBody({ turn, isLast, onRetry, onStop, onNavigate, reveal }) {
    const online = useOnline()
    const again = (label = 'Try again') => (isLast
        ? <button type="button" className="chat-inline-btn" onClick={() => onRetry(turn)}>{label}</button>
        : null)
    if (turn.status === 'limit') {
        return (
            <p className="chat-note">
                {LIMIT_NOTES[turn.scope] || LIMIT_NOTES.window} You can ask again at {timeFormat(turn.retryAt)}.
            </p>
        )
    }
    // This address (a preview or a new domain) is not on the server's list: asking again won't help.
    if (turn.status === 'error' && turn.error === 'ORIGIN') {
        return <p className="chat-note">{ERRORS.ORIGIN} Ask on <a className="chat-link" href={SITE_URL}>{new URL(SITE_URL).host}</a> instead.</p>
    }
    if (turn.status === 'error') {
        return (
            <p className="chat-note">
                {turn.error === 'OFFLINE' && online ? 'You’re back online. This question is still waiting.' : ERRORS[turn.error] || ERRORS.DEFAULT}{' '}
                {turn.error === 'OFFLINE' && !online ? null : again(turn.error === 'OFFLINE' ? 'Ask it now' : undefined)}
                {/* Trying again won't help while a blocker stops the check, so offer another way. */}
                {turn.error?.startsWith?.('VERIFY_') ? <> An ad blocker can cause this. You can also email: <EmailAction linkClassName="chat-link" /></> : null}
            </p>
        )
    }
    const waiting = turn.status === 'streaming' && !turn.a
    return (
        <>
            {waiting ? <div className="chat-note chat-searching"><WaitingNote waking={turn.waking} step={turn.step} onCancel={onStop} /></div> : null}
            {reveal.visible ? (
                <AnswerText text={reveal.visible} onNavigate={onNavigate} citations={turn.citations} settled={turn.status === 'done' && reveal.done} entities={turn.status === 'done' && reveal.done ? turn.entities : undefined} />
            ) : null}
            {turn.status === 'streaming' || !reveal.done ? <span className="chat-caret" aria-hidden="true" /> : null}
            {turn.status === 'stopped' ? <p className="chat-note">Stopped. {again()}</p> : null}
            {turn.status === 'done' && turn.cut ? (
                <p className="chat-note">
                    {CUT_NOTES[turn.interrupted] || 'This answer was cut short.'}{' '}
                    {again()}
                </p>
            ) : null}
        </>
    )
}

TurnBody.propTypes = {
    turn: PropTypes.object.isRequired,
    isLast: PropTypes.bool,
    onRetry: PropTypes.func.isRequired,
    onStop: PropTypes.func.isRequired,
    onNavigate: PropTypes.func.isRequired,
    reveal: PropTypes.shape({ visible: PropTypes.string, done: PropTypes.bool }).isRequired,
}

function SourceLink({ source, onNavigate }) {
    const link = safeHref(source.url)
    if (!link) return <span>{source.title}</span>
    return link.internal
        ? <Link to={link.href} replace className="chat-link" onClick={onNavigate}>{source.title}</Link>
        : (
            <a href={link.href} className="chat-link" target="_blank" rel="noopener noreferrer">
                {source.title}<span className="sr-only"> (opens in a new tab)</span>
            </a>
        )
}

SourceLink.propTypes = { source: PropTypes.object.isRequired, onNavigate: PropTypes.func.isRequired }

/** Memoised: typing in the ask box, or a newer answer arriving, leaves the older turns alone. */
const Turn = memo(function Turn({ turn, onAsk, onRetry, onVote, onStop, onNavigate, isLast, locked, hideNext = false, moved = false }) {
    const streaming = turn.status === 'streaming'
    const reveal = useSmoothText(turn.a || '', streaming)
    // Sources and follow-ups appear once the answer has finished showing.
    const settled = turn.status === 'done' && reveal.done
    // Each page or address is offered once: a card, else a button, else a source.
    const cards = turn.cards || []
    const actions = (turn.actions || []).filter((a) => (a.kind === 'email' ? !(turn.a || '').includes('@') : !cards.some((c) => c.url === a.url)))
    const sources = (turn.sources || []).filter((s) => ![...cards, ...actions].some((c) => c.url === s.url))
    return (
        <li className="chat-turn">
            {moved ? <p className="chat-moved"><span>{turn.about ? `Now about ${turn.about}` : 'Now about the whole site'}</span></p> : null}
            {turn.about && !moved ? <p className="chat-about">About {turn.about}</p> : null}
            <p className="chat-q"><span className="sr-only">You asked: </span>{turn.q}</p>
            <div className="chat-a" aria-busy={streaming || !reveal.done}>
                <span className="sr-only">Answer: </span>
                <TurnBody turn={turn} isLast={isLast} onRetry={onRetry} onStop={onStop} onNavigate={onNavigate} reveal={reveal} />

                {settled && turn.a ? (
                    <>
                    {cards.length ? <AnswerCards cards={cards} onNavigate={onNavigate} /> : null}
                    {actions.length ? <AnswerActions actions={actions} onNavigate={onNavigate} /> : null}
                    <div className="chat-meta">
                        {sources.length ? (
                            <ul className="chat-sources" aria-label="Sources">
                                {sources.map((source) => (
                                    <li key={source.url}><SourceLink source={source} onNavigate={onNavigate} /></li>
                                ))}
                            </ul>
                        ) : <span />}
                        <div className="chat-tools">
                            <AnswerTools turn={turn} onRetry={isLast && !locked && !turn.cut ? onRetry : null} onVote={onVote} />
                            <CopyButton value={() => answerPlainText(turn.a)} name="Copy answer" />
                        </div>
                    </div>
                    </>
                ) : null}
                {settled && turn.unverified ? (
                    <p className="chat-note chat-unverified">
                        Some details here couldn’t be matched to Gaurav’s sources, so check the linked pages.
                    </p>
                ) : null}

                {isLast && settled && !hideNext && turn.followUps?.length ? (
                    <div className="chat-next" role="group" aria-labelledby={`next-${turn.id}`}>
                        <p id={`next-${turn.id}`} className="chat-next__label">Ask next</p>
                        <ul className="chat-next__list">
                            {turn.followUps.map((question) => (
                                <li key={question}>
                                    <button type="button" className="chat-next__item" disabled={locked} onClick={() => onAsk(question)}>
                                        {question}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
            </div>
        </li>
    )
})

Turn.propTypes = {
    turn: PropTypes.object.isRequired,
    onAsk: PropTypes.func.isRequired,
    onRetry: PropTypes.func.isRequired,
    onVote: PropTypes.func.isRequired,
    onStop: PropTypes.func.isRequired,
    onNavigate: PropTypes.func.isRequired,
    isLast: PropTypes.bool,
    locked: PropTypes.bool,
    hideNext: PropTypes.bool,
    moved: PropTypes.bool,
}

const pad = (n) => String(n).padStart(2, '0')
const countdown = (ms) => {
    const total = Math.max(0, Math.ceil(ms / 1000))
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    return h ? `${h}:${pad(m)}:${pad(total % 60)}` : `${m}:${pad(total % 60)}`
}

// The allowance belongs to this browser, not to one chat (D-134): New chat doesn't reset it.
const LOCK_TITLES = {
    day: 'That’s all for today',
    window: 'Time for a short pause',
    minute: 'Time for a short pause',
    network: 'Busy on your network',
    service: 'Back shortly',
}
const LOCK_TEXTS = {
    day: 'You’ve used today’s questions. The allowance is shared by all your chats in this browser and resets at midnight UTC.',
    window: 'You’ve asked a lot of questions in a few minutes, across your chats.',
    minute: 'That was a quick burst of questions, across your chats.',
    network: 'Many questions are coming from your network right now.',
    service: 'The assistant is temporarily unavailable.',
}

/** Shown at the end of the thread while the composer is locked by a limit. */
function LimitNotice({ until, now, scope, onNavigate }) {
    const at = timeFormat(new Date(until).toISOString())
    return (
        <section className="chat-lock" aria-labelledby="chat-lock-title">
            <h3 id="chat-lock-title" className="chat-lock__title" tabIndex={-1}>
                {LOCK_TITLES[scope] || LOCK_TITLES.window}
            </h3>
            <p className="chat-lock__text">
                {LOCK_TEXTS[scope] || LOCK_TEXTS.window}
                {' '}You can ask again at {at}.
            </p>
            <p className="chat-lock__time" aria-hidden="true">
                <span className="chat-lock__count">{countdown(until - now)}</span>
                <span className="chat-lock__unit">until you can ask again</span>
            </p>
            <p className="chat-lock__more">
                Meanwhile, everything is on the site:{' '}
                <Link to="/projects" replace className="chat-link" onClick={onNavigate}>Projects</Link>
                <span aria-hidden="true"> · </span>
                <Link to="/journey" replace className="chat-link" onClick={onNavigate}>Journey</Link>
                <span aria-hidden="true"> · </span>
                <EmailAction label="Email Gaurav" linkClassName="chat-link" />
            </p>
        </section>
    )
}

LimitNotice.propTypes = {
    until: PropTypes.number.isRequired,
    now: PropTypes.number.isRequired,
    scope: PropTypes.string,
    onNavigate: PropTypes.func.isRequired,
}

const QUOTA_FROM = 10 // the meter shows once this many of today's questions or fewer are left

/**
 * "8 questions left today, shared across your chats" with a hairline meter,
 * once few are left. The numbers come from the server (D-134); this only shows them.
 */
function QuotaLine({ quota, locked }) {
    const left = typeof quota.dayLeft === 'number' ? quota.dayLeft : quota.left
    const limit = quota.dayLimit || quota.limit
    const resetAt = quota.dayResetAt || quota.resetAt
    if (locked || typeof left !== 'number' || left > QUOTA_FROM || !limit) return null
    // The day reset while the chat stayed open: the count is old news.
    if (resetAt && Date.parse(resetAt) <= Date.now()) return null
    const share = Math.max(0, Math.min(1, left / limit))
    return (
        <p className="chat__quota">
            <span className="chat__quota-meter" aria-hidden="true">
                <span style={{ transform: `scaleX(${share})` }} />
            </span>
            <span>
                {left === 1 ? '1 question left today' : `${left} questions left today`}, shared across your chats
            </span>
        </p>
    )
}

QuotaLine.propTypes = { quota: PropTypes.object.isRequired, locked: PropTypes.bool }

// Keeps the surface the height of the visible viewport, so the on-screen
// keyboard never covers the composer (iOS/Android).
function useVisualViewport(ref, active) {
    useEffect(() => {
        const vv = window.visualViewport
        if (!active || !vv || !ref.current) return undefined
        const node = ref.current
        const update = () => {
            node.style.setProperty('--chat-vh', `${vv.height}px`)
            node.style.setProperty('--chat-vtop', `${vv.offsetTop}px`)
        }
        update()
        vv.addEventListener('resize', update)
        vv.addEventListener('scroll', update)
        return () => {
            vv.removeEventListener('resize', update)
            vv.removeEventListener('scroll', update)
        }
    }, [ref, active])
}

/**
 * Follow a growing answer, but never past its question: a long answer is read
 * from its first line, not from its end (D-237). Only ever moves down, so a
 * visitor who has scrolled further stays there.
 */
function followTop(node) {
    const last = node.querySelector('.chat-turn:last-child')
    const bottom = node.scrollHeight - node.clientHeight
    const question = last ? node.scrollTop + last.getBoundingClientRect().top - node.getBoundingClientRect().top - 16 : bottom
    return Math.min(bottom, question)
}
function follow(node) {
    node.scrollTop = Math.max(node.scrollTop, followTop(node))
}

function ChatSurface({ open, question, context = null, opened = 0, onClose, returnFocusTo }) {
    const [phase, setPhase] = useState(open ? 'in' : 'closed') // in | open | out | closed
    // What the chat is about (D-156): the item "Ask about this" chose, else the
    // project, article or service page the visitor is on; null for the whole
    // site. Read again on every open, so it is never the previous page's.
    // Only its path is sent with a question, and the server checks it.
    const { pathname } = useLocation()
    const [ctx, setCtx] = useState(() => context || contextFor(pathname))
    const ctxRef = useRef(ctx)
    ctxRef.current = ctx
    useEffect(() => {
        if (open) setCtx(context || contextFor(pathname))
    }, [open, opened, context, pathname])
    const [thread, setThread] = useState(readThread)
    // The hidden note (D-164): shown in the thread but never part of it, so it is
    // never stored, sent to the server or used as context for later questions.
    const [secretTurn, setSecretTurn] = useState(null)
    const [draft, setDraft] = useState(readDraft)
    useEffect(() => { writeDraft(draft) }, [draft])
    const [inputError, setInputError] = useState('')
    const [announce, setAnnounce] = useState('')
    // { left, limit, scope, resetAt } from the last answer; `until` once a limit is hit.
    const [quota, setQuota] = useState(readQuota)
    const [now, setNow] = useState(() => Date.now())
    const [atBottom, setAtBottom] = useState(true)

    const rootRef = useRef(null)
    const scrollRef = useRef(null)
    const colRef = useRef(null)
    const inputRef = useRef(null)
    const abortRef = useRef(null)
    // The answer that is finished on screen but whose connection is still closing
    // (the server logs it, then frees the visitor's one-at-a-time lease).
    const closingRef = useRef(null)
    const stickRef = useRef(true)
    const movedRef = useRef(false) // the visitor has scrolled since their last question
    const historyPushed = useRef(false)

    const visible = phase !== 'closed'
    const streaming = thread.some((t) => t.status === 'streaming')
    const lockedUntil = quota.until ? Date.parse(quota.until) || 0 : 0
    const locked = lockedUntil > now

    // ── open / close lifecycle ─────────────────────────────────────────────
    useEffect(() => {
        if (open) setPhase((p) => (p === 'closed' || p === 'out' ? 'in' : p))
        else setPhase((p) => (p === 'closed' || prefersReducedMotion() ? 'closed' : 'out'))
    }, [open])

    // Reduced motion skips the wipe; a timer finishes it if animationend never fires.
    useEffect(() => {
        if (phase === 'in' && prefersReducedMotion()) setPhase('open')
        if (!SETTLED[phase]) return undefined
        const timer = window.setTimeout(() => setPhase((p) => SETTLED[p] || p), 700)
        return () => window.clearTimeout(timer)
    }, [phase])

    useLayoutEffect(() => {
        if (!visible) return undefined
        const html = document.documentElement
        const main = document.getElementById('main-content')
        const skip = document.querySelector('.skip-link')
        html.classList.add('chat-open')
        // `inert` restyles everything in the page, so it waits for the opening
        // animation to end. Until then the focus trap and the scrim do its job.
        const quiet = window.setTimeout(() => {
            main?.setAttribute('inert', '')
            skip?.setAttribute('inert', '')
        }, prefersReducedMotion() ? 0 : DURATION.enter + 50)
        return () => {
            window.clearTimeout(quiet)
            html.classList.remove('chat-open')
            main?.removeAttribute('inert')
            skip?.removeAttribute('inert')
        }
    }, [visible])

    // Browser Back closes the chat: one history entry while it's open.
    useEffect(() => {
        if (!open) return undefined
        if (!historyPushed.current) {
            window.history.pushState({ ...(window.history.state || {}), gkyChat: true }, '')
            historyPushed.current = true
        }
        const onPop = () => {
            historyPushed.current = false
            onClose()
        }
        window.addEventListener('popstate', onPop)
        return () => window.removeEventListener('popstate', onPop)
    }, [open, onClose])

    const close = useCallback(() => {
        abortRef.current?.abort()
        onClose()
    }, [onClose])
    // The chat's own history entry goes once the panel has folded away: going
    // back makes the router draw the page again, which froze the closing motion.
    useEffect(() => {
        if (phase !== 'closed' || !historyPushed.current) return
        historyPushed.current = false
        if (window.history.state?.gkyChat) window.history.back()
    }, [phase])

    const onAnimationEnd = (event) => {
        if (/^chat-(grow|fold|plain)/.test(event.animationName) && SETTLED[phase]) setPhase(SETTLED[phase])
    }
    // The plate starts at the pill's own place and size, the wide pill or the round
    // button in the footer (D-246): one measurement, then only transforms.
    useLayoutEffect(() => {
        const node = rootRef.current
        if (!node || !SETTLED[phase]) return
        const style = getComputedStyle(node)
        const pill = document.querySelector('.ask-pill')
        const small = Boolean(pill?.hasAttribute('data-small'))
        const askW = parseFloat(style.getPropertyValue(small ? '--ask-h' : '--ask-w'))
        const growX = askW / node.offsetWidth
        // Its left edge inside the panel, which can be outside the panel on a wide screen.
        const left = small ? document.documentElement.clientWidth - 16 - askW - node.offsetLeft : (node.offsetWidth - askW) / 2
        node.style.setProperty('--grow-x', String(growX))
        node.style.setProperty('--grow-y', String(parseFloat(style.getPropertyValue('--ask-h')) / node.offsetHeight))
        node.style.setProperty('--grow-from', `${left / (1 - growX)}px`)
        node.style.setProperty('--pill-left', `${left}px`)
        node.style.setProperty('--pill-w', `${askW}px`)
        node.toggleAttribute('data-from-small', small)
    }, [phase])

    // Active through the closing wipe: it restores focus only after the chrome
    // and dock are visible again (layout cleanups run before this one).
    // Touch screens start on the heading, so the keyboard doesn't cover the
    // starters the moment the chat opens; pointers start in the composer.
    const headingRef = useRef(null)
    const [touchFirst] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches)
    useFocusTrap(rootRef, visible, {
        onEscape: () => (abortRef.current && !closingRef.current ? abortRef.current.abort() : close()),
        // A locked composer can't take focus: start on the heading instead.
        initialFocusRef: touchFirst || locked ? headingRef : inputRef,
        returnFocusTo,
    })
    useVisualViewport(rootRef, visible)

    // ── thread persistence and scrolling ──────────────────────────────────
    // Saved when a question starts and when its answer ends, not on every token.
    // `pagehide` keeps what has arrived if the page goes away in between.
    const threadRef = useRef(thread)
    threadRef.current = thread
    useEffect(() => { writeThread(threadRef.current) }, [thread.length, streaming])
    useEffect(() => {
        const save = () => writeThread(threadRef.current)
        window.addEventListener('pagehide', save)
        return () => window.removeEventListener('pagehide', save)
    }, [])

    useEffect(() => {
        const node = scrollRef.current
        if (node && (thread.length || secretTurn) && stickRef.current) follow(node)
    }, [thread, secretTurn])

    // The answer grows inside its row while it is revealed, without a thread
    // change: keep the view pinned to the bottom as the column grows.
    // With no conversation yet, the chat opens at the top (heading, intro and
    // starters), never scrolled to the bottom while fonts and starters lay out.
    const threadLength = useRef(thread.length)
    threadLength.current = thread.length + (secretTurn ? 1 : 0)
    useEffect(() => {
        const col = colRef.current
        const node = scrollRef.current
        if (!visible || !col || !node) return undefined
        if (!threadLength.current) node.scrollTop = 0
        if (typeof ResizeObserver === 'undefined') return undefined
        const observer = new ResizeObserver(() => {
            if (stickRef.current && threadLength.current) follow(node)
        })
        observer.observe(col)
        return () => observer.disconnect()
    }, [visible])

    const onScroll = () => {
        const node = scrollRef.current
        if (!node) return
        // Only the visitor's own scrolling stops the view from following: the
        // browser also moves it when an answer grows or a list above goes away.
        const top = node.scrollTop
        if (movedRef.current) stickRef.current = top >= followTop(node) - 80
        const end = node.scrollHeight - top - node.clientHeight < 80
        if (end !== atBottom) setAtBottom(end)
    }

    const onMove = () => { movedRef.current = true }

    const toLatest = () => {
        const node = scrollRef.current
        if (!node) return
        stickRef.current = true
        setAtBottom(true)
        node.scrollTo({ top: node.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }

    // When a lock starts, the composer is disabled under the caret: move focus
    // to the notice so keyboard and screen-reader users land on the reason.
    const wasLocked = useRef(locked)
    useEffect(() => {
        if (locked && !wasLocked.current) {
            requestAnimationFrame(() => document.getElementById('chat-lock-title')?.focus({ preventScroll: false }))
        }
        wasLocked.current = locked
    }, [locked])

    // ── limits: remember what is left; while locked, count down each second ──
    // The server is the authority (D-134): opening the chat asks it what is
    // left (spending nothing), and other tabs' updates are mirrored here.
    useEffect(() => { writeQuota(quota) }, [quota])
    // Updates are ordered by server time, so a late reply (another tab, a slow
    // status call) never replaces a newer state (D-136).
    const applyServerQuota = useCallback((server) => {
        const next = fromServer(server)
        if (!next) return
        setQuota((current) => newerQuota(current, next))
        setNow(Date.now())
    }, [])
    useEffect(() => onQuotaChange((value) => { setQuota((current) => newerQuota(current, value)); setNow(Date.now()) }), [])
    // Opening the chat asks the server what is left (and, for a browser
    // without a cookie yet, gets its one identity): the first question waits
    // for this, so tabs opened together don't each start with a different id.
    // The same request wakes a sleeping assistant, so it starts before the first
    // question is typed; if it failed, asking starts it again.
    const wakeRef = useRef({ promise: null, stop: null, ready: false })
    const wake = useCallback(() => {
        const current = wakeRef.current
        if (current.promise) return current.promise
        const controller = new AbortController()
        const next = { ready: false, stop: () => controller.abort() }
        next.promise = wakeAssistant({ sessionId: getSessionId(), signal: controller.signal }).then(({ quota: server }) => {
            next.ready = true
            applyServerQuota(server)
        }, (error) => {
            if (wakeRef.current === next) wakeRef.current = { promise: null, stop: null, ready: false }
            throw error
        })
        next.promise.catch(() => {}) // asking reports it; opening stays quiet
        wakeRef.current = next
        return next.promise
    }, [applyServerQuota])
    useEffect(() => {
        if (!open) return undefined
        wake()
        return () => {
            wakeRef.current.stop?.()
            wakeRef.current = { promise: null, stop: null, ready: false }
        }
    }, [open, wake])
    useEffect(() => {
        if (!lockedUntil || lockedUntil <= Date.now()) return undefined
        const timer = window.setInterval(() => {
            const t = Date.now()
            setNow(t)
            if (t >= lockedUntil) {
                window.clearInterval(timer)
                setQuota((q) => ({ ...q, until: null, left: undefined }))
                setAnnounce('You can ask questions again.')
            }
        }, 1000)
        return () => window.clearInterval(timer)
    }, [lockedUntil])

    // ── asking ─────────────────────────────────────────────────────────────
    const update = (id, patch) => setThread((turns) => turns.map((t) => (t.id === id ? { ...t, ...(typeof patch === 'function' ? patch(t) : patch) } : t)))

    const sentAt = useRef(0)
    const openRef = useRef(open)
    openRef.current = open
    const ask = useCallback(async (raw, replaceId = null) => {
        const q = String(raw || '').trim()
        // A follow-up pressed as an answer ends is not lost (D-237): it shows at
        // once and is sent when the finished answer's connection has closed.
        const closing = closingRef.current
        if (abortRef.current && !closing) return
        if (quota.until && Date.parse(quota.until) > Date.now()) return
        if (!q) {
            setInputError(ERRORS.EMPTY_QUESTION)
            return
        }
        if (q.length > MAX_CHARS) {
            setInputError(ERRORS.TOO_LONG)
            return
        }
        setInputError('')
        // A suggested question or a retry leaves a half-written one alone.
        setDraft((text) => (text.trim() === q ? '' : text))
        stickRef.current = true
        movedRef.current = false

        // The hidden note (D-164): answered here, before any request, quota or storage.
        if (isSecretCode(q)) {
            const { CHAT_NOTE } = await import('../../lib/easterEggs/notes.js')
            // The letter scrolls its own start into view; don't pin to the bottom.
            stickRef.current = false
            setSecretTurn({ id: newId(), q })
            setAnnounce(CHAT_NOTE)
            if (!touchFirst) requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
            return
        }
        setSecretTurn(null)

        const id = newId()
        // `page`: what the turn was asked about (D-156), so a new context can offer its own questions.
        const turn = { id, q, a: '', status: 'streaming', waking: !wakeRef.current.ready, sources: [], followUps: [], page: ctxRef.current?.path || null, about: ctxRef.current?.label || null }
        setThread((turns) => [...turns.filter((t) => t.id !== replaceId), turn])
        setAnnounce('')

        const controller = new AbortController()
        abortRef.current = controller
        closingRef.current = null
        let closed = () => {}
        const closedPromise = new Promise((resolve) => { closed = resolve })
        const cancelled = new Promise((_, reject) => {
            controller.signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')), { once: true })
        })
        cancelled.catch(() => {})
        const session = getSessionId()
        sentAt.current = Date.now()
        let answer = ''
        try {
            // The question leaves once, and only after the assistant has answered the
            // opening request (identity, allowance, awake). Cancel ends the wait.
            if (!wakeRef.current.ready) {
                await Promise.race([wake(), cancelled])
                update(id, { waking: false })
            }
            if (closing) await Promise.race([closing, cancelled])
            await streamChat({
                sessionId: session,
                question: q,
                page: ctxRef.current?.path,
                signal: controller.signal,
                onStatus: (step) => update(id, { step }),
                onDelta: (text) => {
                    answer += text
                    update(id, (t) => ({ a: t.a + text }))
                },
                onDone: ({ sid, entities, cards, actions, sources, followUps, quota: left, citations, unverified, cut, interrupted: why }) => {
                    closingRef.current = closedPromise
                    // Ended before a word arrived: nothing to show but the way to ask again.
                    if (!answer && why) {
                        update(id, { status: 'error', error: 'DEFAULT' })
                        setAnnounce(ERRORS.DEFAULT)
                        return
                    }
                    update(id, { status: 'done', sid, session, entities, cards, actions, sources, followUps, citations, unverified, cut, interrupted: why })
                    setAnnounce(why ? `${answer} (The answer was cut short.)` : answer)
                    // The last question of a window locks now, not after a refused one.
                    if (left && typeof left.left === 'number') applyServerQuota(left)
                },
                onBusy: () => {
                    update(id, { status: 'error', error: 'BUSY' })
                    setAnnounce(ERRORS.BUSY)
                },
                onLimit: (retryAt, scope) => {
                    update(id, { status: 'limit', retryAt, scope })
                    setQuota((q) => ({ ...q, left: 0, scope, until: retryAt }))
                    setNow(Date.now())
                    setAnnounce(`You have reached the question limit. You can ask again at ${timeFormat(retryAt)}.`)
                },
            })
        } catch (error) {
            if (controller.signal.aborted) {
                update(id, interrupted())
            } else if (answer) {
                // Half an answer is still worth reading: keep it and say it is cut.
                update(id, { status: 'done', cut: true, interrupted: 'connection' })
                setAnnounce(`${answer} (${CUT_NOTES.connection})`)
            } else {
                const code = errorCode(error)
                // It could not be reached: "Try again" checks that it is awake first.
                if (code === 'NETWORK' || code === 'TIMEOUT') wakeRef.current = { promise: null, stop: null, ready: false }
                update(id, { status: 'error', error: code })
                setAnnounce(ERRORS[code])
            }
        } finally {
            closed()
            // A follow-up may have started already; its request is its own.
            if (abortRef.current === controller) {
                abortRef.current = null
                closingRef.current = null
                if (!touchFirst && openRef.current) requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
            }
        }
    }, [touchFirst, quota.until, applyServerQuota, wake])

    // A question passed in (⌘K, a deep link) is asked once the surface is up.
    // The guard resets on close, so the same question can be passed in again,
    // and it is only set when a stream isn't already running (ask would skip it).
    const askedInitial = useRef(null)
    useEffect(() => {
        if (!open || !question) {
            askedInitial.current = null
            return
        }
        if (askedInitial.current !== question && !abortRef.current) {
            askedInitial.current = question
            ask(question)
        }
    }, [open, question, ask])

    useEffect(() => () => abortRef.current?.abort(), [])

    const stop = useCallback(() => abortRef.current?.abort(), [])
    const retry = useCallback((turn) => ask(turn.q, turn.id), [ask])
    const vote = useCallback((id, value) => {
        setThread((turns) => {
            const next = turns.map((t) => (t.id === id ? { ...t, vote: value } : t))
            writeThread(next)
            return next
        })
    }, [])
    const newChat = () => {
        stop()
        clearThread()
        resetSession()
        setThread([])
        setSecretTurn(null)
        setAnnounce('')
        inputRef.current?.focus()
    }
    // Following a link leaves the chat state for that page. Chat links navigate
    // with `replace`, so the destination takes the chat's own history entry
    // instead of stacking a duplicate of the page under it.
    const onNavigate = useCallback(() => {
        abortRef.current?.abort()
        historyPushed.current = false
        onClose()
    }, [onClose])

    // The ask box starts in the middle of the start screen and, on the first
    // question, glides to its place at the bottom (the one motion moment of
    // the chat besides the opening wipe and the caret). FLIP: measure before,
    // measure after, animate the difference with a transform.
    const composerRef = useRef(null)
    const glideFrom = useRef(null)
    const empty = thread.length === 0 && !secretTurn
    useLayoutEffect(() => {
        const node = composerRef.current
        const from = glideFrom.current
        glideFrom.current = null
        if (!node || from === null || empty || prefersReducedMotion()) return
        const dy = from - node.getBoundingClientRect().top
        if (Math.abs(dy) < 4) return
        node.style.transition = 'none'
        node.style.setProperty('--glide', `${dy}px`)
        node.getBoundingClientRect() // commit the start position
        node.style.transition = ''
        node.style.setProperty('--glide', '0px')
    }, [empty])
    const askFromStart = (text) => {
        if (empty && composerRef.current) glideFrom.current = composerRef.current.getBoundingClientRect().top
        ask(text)
    }

    // Auto-grow the composer up to ~4 lines (again when it moves).
    useLayoutEffect(() => {
        const node = inputRef.current
        if (!node) return
        node.style.height = 'auto'
        node.style.height = `${Math.min(node.scrollHeight, 112)}px`
    }, [draft, visible, empty])

    if (!visible) return null

    const lastId = thread[thread.length - 1]?.id
    // Opened about something the thread has not asked about yet: its own
    // questions take the place of the last answer's "Ask next" (D-156).
    const lastTurn = thread[thread.length - 1]
    const newContext = Boolean(ctx && lastTurn && lastTurn.status !== 'streaming' && lastTurn.page !== ctx.path)
    const sendLabel = streaming ? 'Stop answering' : 'Ask'

    const composer = (
        <form
            ref={composerRef}
            className={`chat__composer ${empty ? 'chat__composer--home' : 'chat__composer--dock'}`}
            onSubmit={(event) => {
                event.preventDefault()
                // Send turns into Stop in place: the second half of a double click is not a Stop.
                if (streaming) { if (Date.now() - sentAt.current > 600) stop() }
                else if (!locked) askFromStart(draft)
            }}
        >
            <label htmlFor="chat-input" className="sr-only">Your question about Gaurav</label>
            <textarea
                id="chat-input"
                ref={inputRef}
                className="chat__input"
                rows={1}
                value={draft}
                name="question"
                autoComplete="off"
                placeholder={locked
                    ? `You can ask again at ${timeFormat(new Date(lockedUntil).toISOString())}`
                    : empty ? (ctx ? `Ask about this ${ctx.kind}` : 'Ask about a project or skill') : 'Ask a follow-up…'}
                disabled={locked}
                aria-describedby={inputError ? 'chat-input-error' : undefined}
                aria-invalid={inputError ? true : undefined}
                onChange={(event) => {
                    setDraft(event.target.value)
                    // Said while typing, and the text is never cut without a word.
                    setInputError(event.target.value.trim().length > MAX_CHARS ? ERRORS.TOO_LONG : '')
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        if (!streaming && !locked) askFromStart(draft)
                    }
                }}
            />
            {draft.length >= COUNTER_FROM ? (
                <span className={`chat__count ${draft.length > MAX_CHARS ? 'is-over' : ''}`} aria-hidden="true">
                    {draft.length}/{MAX_CHARS}
                </span>
            ) : null}
            <button type="submit" className={`chat__send ${streaming ? 'is-stop' : ''}`} disabled={(locked && !streaming) || (!streaming && !draft.trim())} aria-label={sendLabel} title={sendLabel}>
                {streaming ? (
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="1.5" fill="currentColor" /></svg>
                ) : (
                    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 13V3.5M3.5 8 8 3.5 12.5 8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
            </button>
            {inputError
                ? <p id="chat-input-error" className="chat__error" role="alert">{inputError}</p>
                : <QuotaLine quota={quota} locked={locked} />}
        </form>
    )

    return (
        <>
        <div className={`chat-scrim ${phase === 'out' ? 'chat-scrim--out' : ''}`} onClick={close} aria-hidden="true" />
        <div
            ref={rootRef}
            className={`chat chat--${phase} ${empty ? 'is-home' : 'is-thread'} ${locked ? 'is-locked' : ''} ${pillHidden(pathname) ? 'chat--plain' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-title"
            onAnimationEnd={onAnimationEnd}
        >
            <div className="chat__plate" aria-hidden="true" />
            {phase === 'in' || phase === 'out' ? (
                <span className="chat__pill" aria-hidden="true"><MessageCircle />{pillLabel(pathname)}</span>
            ) : null}
            <div className="chat__bar">
                <p className="chat__mark">
                    <span className="chat__dot" aria-hidden="true" />
                    <span className="chat__mark-name">Ask</span>
                    {ctx ? (
                        <span className="chat__context">
                            <span className="chat__context-label">About</span>
                            <span className="chat__context-name" title={ctx.label}>{ctx.label}</span>
                            <button type="button" className="chat-text-btn chat__context-clear" onClick={() => setCtx(null)} aria-label={`Clear ${ctx.label} and ask about the whole site`}>
                                Clear
                            </button>
                        </span>
                    ) : (
                        <span className="chat__mark-note">Answers from Gaurav’s own site and projects</span>
                    )}
                </p>
                <div className="chat__bar-actions">
                    {!empty ? (
                        <button type="button" className="chat-text-btn" onClick={newChat}>New chat</button>
                    ) : null}
                    <button type="button" className="chat-text-btn" onClick={close}>
                        Close <kbd className="chat-kbd">Esc</kbd>
                    </button>
                </div>
            </div>

            <div ref={scrollRef} className="chat__scroll" onScroll={onScroll} onWheel={onMove} onTouchMove={onMove} onPointerDown={onMove} onKeyDown={onMove}>
                <div ref={colRef} className="chat__col">
                    {empty ? (
                        <section className="chat-home">
                            <h2 id="chat-title" ref={headingRef} tabIndex={-1} className="chat-home__title">
                                {headingFor(ctx)}
                            </h2>
                            {composer}
                            <ul className="chat-suggest" aria-label="Suggested questions">
                                {(ctx ? startersFor(ctx) : HOME_STARTERS).map((starter) => (
                                    <li key={starter}>
                                        <button type="button" className="chat-suggest__item" disabled={locked} onClick={() => askFromStart(starter)}>
                                            {starter}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            <p className="chat-home__note">
                                Answers come only from Gaurav’s own material: this site and his public projects.
                                Questions, answers and your thumbs up or down are stored for 180 days, to remember this conversation and to improve the answers.
                            </p>
                        </section>
                    ) : (
                        <>
                            <h2 id="chat-title" ref={headingRef} tabIndex={-1} className="sr-only">Conversation about Gaurav’s work</h2>
                            <ol className="chat-thread" aria-label="Conversation">
                                {thread.map((turn, i) => (
                                    <Turn
                                        key={turn.id}
                                        turn={turn}
                                        isLast={turn.id === lastId}
                                        onAsk={ask}
                                        onRetry={retry}
                                        onVote={vote}
                                        onStop={stop}
                                        onNavigate={onNavigate}
                                        locked={locked}
                                        hideNext={newContext}
                                        moved={i > 0 && (thread[i - 1].page || null) !== (turn.page || null)}
                                    />
                                ))}
                                {secretTurn ? (
                                    <Suspense fallback={null}>
                                        <SecretLetter key={secretTurn.id} question={secretTurn.q} />
                                    </Suspense>
                                ) : null}
                            </ol>
                            {newContext ? (
                                <div className="chat-next chat-next--context" role="group" aria-labelledby="chat-next-context">
                                    <p id="chat-next-context" className="chat-next__label">About {ctx.label}</p>
                                    <ul className="chat-next__list">
                                        {startersFor(ctx).map((question) => (
                                            <li key={question}>
                                                <button type="button" className="chat-next__item" disabled={locked} onClick={() => ask(question)}>
                                                    {question}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}
                        </>
                    )}

                    {locked ? <LimitNotice until={lockedUntil} now={now} scope={quota.scope} onNavigate={onNavigate} /> : null}
                </div>
            </div>

            {!atBottom && thread.length ? (
                <button type="button" className="chat__latest" onClick={toLatest}>
                    Latest <span aria-hidden="true">↓</span>
                </button>
            ) : null}

            {empty ? null : composer}

            <div className="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
        </div>
        </>
    )
}

ChatSurface.propTypes = {
    open: PropTypes.bool.isRequired,
    question: PropTypes.string,
    context: PropTypes.shape({ path: PropTypes.string, label: PropTypes.string, kind: PropTypes.string }),
    opened: PropTypes.number,
    onClose: PropTypes.func.isRequired,
    returnFocusTo: PropTypes.instanceOf(typeof HTMLElement === 'undefined' ? Object : HTMLElement),
}

export default ChatSurface
