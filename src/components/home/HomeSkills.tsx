// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import Optional from '../Optional'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import type { FocusEvent, MouseEvent, PointerEvent } from 'react'
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import home from 'virtual:home-data'

const GROUPS = home.skillGroups
/** Long enough to cross a skill without opening it, and to reach the card without losing it. */
const OPEN_MS = 120
const CLOSE_MS = 220

const loadCard = () => import('./SkillCard')
const SkillCard = lazy(loadCard)
const prefetch = () => { void loadCard().catch(() => undefined) }

/** A longer group shows its best few, with the rest one press away. */
const LONG = 8
const SHORT = 6

const cardId = (name: string) => `skill-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

/** One card at a time. A mouse opens it by resting, a finger by tapping, the keyboard by focus. */
function useSkillCard() {
    const [open, setOpen] = useState<string | null>(null)
    const list = useRef<HTMLDivElement>(null)
    const timer = useRef(0)
    /** The card that is open or about to be. */
    const goal = useRef<string | null>(null)
    /** Closed with Esc: stays closed until the mouse has left and come back. */
    const dismissed = useRef<string | null>(null)

    const after = useCallback((ms: number, name: string | null) => {
        goal.current = name
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setOpen(name), ms)
    }, [])
    const now = useCallback((name: string | null) => {
        goal.current = name
        window.clearTimeout(timer.current)
        setOpen(name)
    }, [])
    const hover = useCallback((name: string) => {
        if (dismissed.current === name || goal.current === name) return
        dismissed.current = null
        after(OPEN_MS, name)
    }, [after])
    const leave = useCallback((name: string) => {
        dismissed.current = null
        // The keyboard may have opened another skill's card meanwhile.
        if (goal.current === name) after(CLOSE_MS, null)
    }, [after])
    useEffect(() => () => window.clearTimeout(timer.current), [])

    useEffect(() => {
        if (!open) return
        const skill = () => list.current?.querySelector<HTMLElement>('[aria-expanded="true"]')
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            const button = skill()
            const inside = button?.parentElement?.contains(document.activeElement)
            // Focus was on a link in the card, which is about to go. Before closing: focus opens the card.
            if (inside && document.activeElement !== button) button?.focus({ preventScroll: true })
            now(null)
            dismissed.current = open
        }
        const onPointerDown = (event: globalThis.PointerEvent) => {
            if (!skill()?.parentElement?.contains(event.target as Node)) now(null)
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown)
        return () => {
            document.removeEventListener('keydown', onKeyDown)
            document.removeEventListener('pointerdown', onPointerDown)
        }
    }, [open, now])

    return { open, list, now, hover, leave }
}

type SkillCardState = ReturnType<typeof useSkillCard>

function Skill({ name, count, card, hidden }: { name: string; count: number; card: SkillCardState; hidden: boolean }) {
    if (count === 0) return <li className="hm-chip" hidden={hidden}>{name}</li>
    const isOpen = card.open === name

    // Movement, not entering: cards that open and close under a resting mouse also "enter" and "leave".
    const onPointerMove = (event: PointerEvent) => { if (event.pointerType === 'mouse') card.hover(name) }
    const onPointerLeave = (event: PointerEvent) => { if (event.pointerType === 'mouse') card.leave(name) }
    // Focus from the keyboard only: a tap also focuses, and opens on its click.
    const onFocus = (event: FocusEvent<HTMLButtonElement>) => { if (event.currentTarget.matches(':focus-visible')) card.now(name) }
    const onBlur = (event: FocusEvent<HTMLLIElement>) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) card.now(null)
    }
    // A second tap closes. A mouse and the keyboard have it open already, so for them a click keeps it.
    const onClick = (event: MouseEvent<HTMLButtonElement>) => {
        const byTouch = (event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch'
        card.now(isOpen && byTouch ? null : name)
    }

    return (
        <li className="hm-skill" hidden={hidden} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} onBlur={onBlur}>
            <button type="button" className="hm-chip hm-chip--link" aria-expanded={isOpen} aria-controls={isOpen ? cardId(name) : undefined} onFocus={onFocus} onClick={onClick}>
                {name}
                <span className="hm-chip__count">{count}<span className="sr-only"> {count === 1 ? 'project' : 'projects'}</span></span>
            </button>
            {isOpen ? <Optional><Suspense fallback={null}><SkillCard id={cardId(name)} name={name} count={count} /></Suspense></Optional> : null}
        </li>
    )
}

type Group = (typeof GROUPS)[number]

function SkillGroup({ group: { id, title, skills }, card }: { group: Group; card: SkillCardState }) {
    const [all, setAll] = useState(skills.length <= LONG)
    const listId = `skills-${id}`
    return (
        <div className="hm-skills__group">
            <h3>{title}</h3>
            <ul id={listId}>
                {skills.map((skill, i) => <Skill key={skill.name} {...skill} card={card} hidden={!all && i >= SHORT} />)}
                {skills.length > LONG ? (
                    <li>
                        <button type="button" className="hm-chip hm-skills__more" aria-expanded={all} aria-controls={listId} onClick={() => setAll(!all)}>
                            {all ? 'Show less' : `Show ${skills.length - SHORT} more`}
                            <span className="sr-only"> in {title}</span>
                        </button>
                    </li>
                ) : null}
            </ul>
        </div>
    )
}

export default function HomeSkills() {
    const card = useSkillCard()
    return (
        <section className="hm-section hm-skills-section" data-open={card.open ? '' : undefined} aria-labelledby="skills" onPointerEnter={prefetch} onFocus={prefetch}>
            <Reveal><SectionHeader id="skills" label="Skills" hint="Number = projects using it" /></Reveal>
            <Reveal className="ds-inset" order={1}>
                <div className="hm-skills" ref={card.list}>
                    {GROUPS.map((group) => <SkillGroup key={group.id} group={group} card={card} />)}
                </div>
            </Reveal>
        </section>
    )
}
