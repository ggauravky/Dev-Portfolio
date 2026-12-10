// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The chat letter (D-164, D-165): what the assistant "answers" to the exact
// code. Lazy, with its words and styles, so the chat chunk carries neither.
// Rendered as a turn of the thread but never part of it (ChatSurface keeps it
// out of storage, requests and context).

import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { CHAT_LETTER } from '../../lib/easterEggs/notes.js'
import { prefersReducedMotion } from '../../lib/motion'
import letterCss from './SecretLetter.css?inline'

if (typeof document !== 'undefined' && !document.getElementById('chat-letter-css')) {
    const style = document.createElement('style')
    style.id = 'chat-letter-css'
    style.textContent = letterCss
    document.head.appendChild(style)
}

const HEART = 'M24 40.5c-.6 0-1.1-.2-1.6-.6C14.3 33.4 5 26 5 16.8 5 10.8 9.6 6 15.3 6c3.6 0 6.7 1.9 8.7 4.8C26 7.9 29.1 6 32.7 6 38.4 6 43 10.8 43 16.8c0 9.2-9.3 16.6-17.4 23.1-.5.4-1 .6-1.6.6Z'

function SecretLetter({ question }) {
    const ref = useRef(null)
    const { greeting, paragraphs, finale, closing, name } = CHAT_LETTER

    // A letter is read from the top: bring its start into view, not its end.
    useEffect(() => {
        ref.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }, [])

    let step = 0
    const next = () => ({ '--step': step++ })

    return (
        <li ref={ref} className="chat-turn">
            <p className="chat-q"><span className="sr-only">You asked: </span>{question}</p>
            <article className="chat-letter" aria-label="A letter for Khushi">
                <svg className="chat-letter__heart" viewBox="0 0 48 44" aria-hidden="true" focusable="false">
                    <g>
                        <path className="chat-letter__heart-fill" d={HEART} />
                        <path className="chat-letter__heart-line" d={HEART} pathLength="1" />
                    </g>
                </svg>
                <p className="chat-letter__greeting" data-step="" style={next()}>{greeting}</p>
                <div className="chat-letter__body">
                    {paragraphs.map((text) => <p key={text} data-step="" style={next()}>{text}</p>)}
                </div>
                <p className="chat-letter__finale" data-step="" style={next()}>{finale}</p>
                <p className="chat-letter__closing" data-step="" style={next()}>{closing}</p>
                <p className="chat-letter__name" style={{ '--step': step }}>
                    <span className="chat-letter__script">{name}</span>
                    <span className="chat-letter__love" aria-hidden="true">♡</span>
                </p>
            </article>
        </li>
    )
}

SecretLetter.propTypes = { question: PropTypes.string.isRequired }

export default SecretLetter
