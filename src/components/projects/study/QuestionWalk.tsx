// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// "Follow a question": the path one question takes through the assistant, one
// step at a time. A recorded walkthrough; it never calls the assistant.
// Every line is always on the page, so nothing jumps and nothing needs playing.

import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, Pause, Play, RotateCcw } from 'lucide-react'
import { chat, walks } from '../../../data/portfolioStudy'
import Button from '../../controls/Button'

const STEP_MS = 2600

export default function QuestionWalk() {
    const [walk, setWalk] = useState(walks[0])
    const [at, setAt] = useState(0)
    const [playing, setPlaying] = useState(false)
    const [open, setOpen] = useState<string | null>(null)
    const choices = useRef<(HTMLButtonElement | null)[]>([])

    const last = walk.path.length - 1
    const finished = at === last

    useEffect(() => {
        if (!playing) return undefined
        if (finished) {
            setPlaying(false)
            return undefined
        }
        const timer = window.setTimeout(() => setAt(at + 1), STEP_MS)
        return () => window.clearTimeout(timer)
    }, [playing, at, finished])

    const goTo = (index: number) => {
        setPlaying(false)
        setAt(Math.min(last, Math.max(0, index)))
    }
    const choose = (index: number) => {
        setWalk(walks[index])
        setAt(0)
        setOpen(null)
        setPlaying(false)
    }
    const play = () => {
        if (finished) setAt(0)
        setOpen(null)
        setPlaying(!playing)
    }
    const onChoiceKey = (event: KeyboardEvent, index: number) => {
        const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
        if (!move) return
        event.preventDefault()
        const next = (index + move + walks.length) % walks.length
        choose(next)
        choices.current[next]?.focus()
    }

    const [stepId, stepLine] = walk.path[at]
    const stepName = chat.steps.find(({ id }) => id === stepId)?.name

    return (
        <div className="st-walk">
            <div className="st-walk__choices" role="radiogroup" aria-label="Sample question">
                {walks.map((choice, index) => {
                    const chosen = choice.id === walk.id
                    return (
                        <button
                            key={choice.id}
                            ref={(el) => { choices.current[index] = el }}
                            type="button"
                            role="radio"
                            aria-checked={chosen}
                            tabIndex={chosen ? 0 : -1}
                            onClick={() => choose(index)}
                            onKeyDown={(event) => onChoiceKey(event, index)}
                        >
                            <span>{choice.question}</span>
                            <small>{choice.kind}</small>
                        </button>
                    )
                })}
            </div>

            <div className="st-walk__bar" role="group" aria-label="Walkthrough controls">
                <Button kind="solid" icon={playing ? Pause : finished ? RotateCcw : Play} onClick={play}>
                    {playing ? 'Pause' : finished ? 'Play again' : 'Play'}
                </Button>
                <Button icon={ArrowLeft} disabled={at === 0} onClick={() => goTo(at - 1)}>Back</Button>
                <Button icon={ArrowRight} disabled={finished} onClick={() => goTo(at + 1)}>Next</Button>
                <span className="st-walk__count"><span className="sr-only">Step </span>{at + 1} of {last + 1}</span>
            </div>
            <p className="sr-only" aria-live="polite">{stepName}. {stepLine}{finished ? ` ${walk.end}` : ''}</p>

            <ol className="st-walk__path">
                {chat.steps.map(({ id, name, text }) => {
                    const place = walk.path.findIndex(([step]) => step === id)
                    const state = place === -1 ? 'skipped' : place === at ? 'now' : place < at ? 'done' : 'ahead'
                    const expanded = open === id
                    return (
                        <li key={id} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
                            <button
                                type="button"
                                aria-expanded={expanded}
                                aria-controls={`walk-${id}`}
                                onClick={() => {
                                    setPlaying(false)
                                    setOpen(expanded ? null : id)
                                }}
                            >
                                <strong>{name}</strong>
                                <span>{place === -1 ? 'Not needed for this question' : walk.path[place][1]}</span>
                                <ChevronDown aria-hidden="true" />
                            </button>
                            <p id={`walk-${id}`} hidden={!expanded}>{text}</p>
                        </li>
                    )
                })}
            </ol>
            <p className="st-walk__end" data-shown={finished || undefined}>{walk.end}</p>
        </div>
    )
}
