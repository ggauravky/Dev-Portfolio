// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Home hero, "Curiosity, compiled." (D-179). Title page of the book: who he
// is, what he does and where the work is, readable in seconds without touching
// the atlas. The static shell in index.html paints the intro column with the
// same markup and classes, so the headline and lede (LCP candidates) are on
// screen at full opacity before React (D-147).
//
// Motion moments (max 3): (1) arrival, pen notes and the underline draw once;
// (2) atlas collection switch; (3) a pen loop drawn round a doorway's name
// while the phrase that points at it is hovered or focused. The headline's weight axis (S6) is feedback, not a moment.
//
// Pen notes step aside while the thing they point at is being looked at
// (hovered, focused, or, on touch, just tapped) and come back when it ends,
// every time (D-180). That is CSS (:has with a short return delay, so moving
// between related targets never flickers), plus `hintMuted` for the atlas on
// touch, where there is no hover to end.

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { getAtlas } from '../../../lib/atlas'
import { journeyData } from '../../../data/journeyData'
import { siteStatus, isAvailable } from '../../../data/siteStatus'
import { timeFormat, useLucknowTime } from '../../../lib/liveStatus'
import { prefersReducedMotion } from '../../../lib/motion'
import { Button, CopyEmail, LiveDot, TextLink } from '../../ui'
import AxisHeadline from './AxisHeadline'
import PenNote, { PenUnderline } from './PenNote'
import Atlas from './Atlas'
import './HomeHero.css'
import './Atlas.css'

const ATLAS = getAtlas()
const HAS = new Set(ATLAS.collections.map((c) => c.id))
const DEFAULT_CAT = HAS.has('full') ? 'full' : ATLAS.collections[0]?.id

const HEADLINE = [
    { text: 'Curiosity,', className: 'axis-line--one' },
    { text: 'compiled.', italic: true, className: 'axis-line--two', after: <PenUnderline className="hh-underline" /> },
]

// Latest experience, from the journey (completed: Aug – Nov 2026). Hidden if the id goes away.
const LATEST = journeyData.find((item) => item.id === 'ashoksoft-fullstack-intern-2026')

const ENGAGED_MS = 6000

/** Selection: one collection and, optionally, the item previewed in it. */
function pick(state, action) {
    if (action.type === 'select') {
        if (!HAS.has(action.cat)) return state
        const key = action.key ?? (action.cat === state.cat ? state.key : null)
        return action.cat === state.cat && key === state.key ? state : { cat: action.cat, key }
    }
    if (action.type === 'preview') return action.key === state.key ? state : { ...state, key: action.key }
    return state
}

const whenIdle = (fn) => ('requestIdleCallback' in window
    ? window.requestIdleCallback(fn, { timeout: 1800 })
    : window.setTimeout(fn, 500))

/** A lede phrase or role that points at a collection: a real #atlas link. */
function Pointer({ cat, className, children, onLink, onPick }) {
    if (!HAS.has(cat)) return <span className={className}>{children}</span>
    return (
        <a
            href="#atlas"
            className={className}
            data-cat={cat}
            onClick={(e) => onPick(e, cat)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') onLink({ cat, from: e.currentTarget }) }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') onLink(null) }}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onLink({ cat, from: e.currentTarget }) }}
            onBlur={() => onLink(null)}
        >
            {children}
        </a>
    )
}

Pointer.propTypes = {
    cat: PropTypes.string.isRequired,
    className: PropTypes.string,
    children: PropTypes.node,
    onLink: PropTypes.func.isRequired,
    onPick: PropTypes.func.isRequired,
}

function HomeHero() {
    const rootRef = useRef(null)
    const engagedRef = useRef(0)
    const [{ cat, key: previewKey }, dispatch] = useReducer(pick, { cat: DEFAULT_CAT, key: null })
    const [link, setLink] = useState(null)
    const [engaged, setEngaged] = useState(false)
    const now = useLucknowTime()
    const availability = siteStatus.availability

    // Pen arrival: after fonts and idle, with a fail-safe; once per mount.
    useEffect(() => {
        const root = rootRef.current
        if (!root) return undefined
        let done = false
        const arrive = () => {
            if (done) return
            done = true
            root.setAttribute('data-pen', '')
        }
        if (prefersReducedMotion()) {
            arrive()
            return undefined
        }
        const failSafe = window.setTimeout(arrive, 2500)
        ;(document.fonts?.ready || Promise.resolve()).then(() => whenIdle(arrive))
        return () => {
            done = true
            window.clearTimeout(failSafe)
        }
    }, [])
    useEffect(() => () => window.clearTimeout(engagedRef.current), [])

    // Touch only: with no hover to end, a tap mutes the atlas hint for a few
    // seconds and it comes back on its own. Mouse and keyboard use CSS (the
    // hint steps aside while the doorways are hovered or focused).
    const engage = useCallback(() => {
        if (!window.matchMedia?.('(hover: none), (pointer: coarse)').matches) return
        setEngaged(true)
        window.clearTimeout(engagedRef.current)
        engagedRef.current = window.setTimeout(() => setEngaged(false), ENGAGED_MS)
    }, [])

    const select = useCallback((id, key = null) => {
        dispatch({ type: 'select', cat: id, key })
        engage()
    }, [engage])

    const preview = useCallback((key) => {
        dispatch({ type: 'preview', key })
        engage()
    }, [engage])

    const onLink = useCallback((next) => {
        setLink(next)
        if (next) select(next.cat)
    }, [select])

    // Click / tap / Enter on a phrase: select, and bring the atlas into view
    // when it is below the fold (phones, tablets, short screens).
    const onPick = useCallback((event, id) => {
        event.preventDefault()
        select(id)
        const atlas = document.getElementById('atlas')
        if (!atlas) return
        const rect = atlas.getBoundingClientRect()
        const keyboard = event.detail === 0
        if (rect.top > window.innerHeight * 0.6 || rect.bottom < 0) {
            atlas.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
        }
        if (keyboard) {
            atlas.querySelector(`[data-door="${id}"] .door__btn`)?.focus({ preventScroll: true })
        }
    }, [select])

    return (
        <section ref={rootRef} className="hh" aria-labelledby="home-title">
            <div className="hh__wrap">
                <p className="hh__mast">
                    <span className="hh__mast-place">
                        <span className="hh__mast-lead">Independent portfolio · </span>Lucknow, India
                        <span className="hh__mast-time"> · <time dateTime={now.toISOString()}>{timeFormat.format(now)} IST</time></span>
                    </span>
                    {availability ? (
                        <span className="hh__mast-status">
                            {isAvailable() ? <LiveDot className="hh__dot" /> : null}
                            {availability.label}
                        </span>
                    ) : null}
                </p>

                <div className="hh__grid">
                    <div className="hh__intro">
                        <p className="hh__eyebrow">Software, systems and machine learning</p>
                        <AxisHeadline id="home-title" className="hh-title" lines={HEADLINE} />
                        <PenNote variant="loop-up" className="hh-note hh-note--compile" delay={500}>from thought to code.</PenNote>

                        <div className="hh__identity">
                            <p className="hh__label">The person behind the work</p>
                            <p className="hh__name-row">
                                <Link to="/about" className="hh__name">Gaurav Kumar Yadav</Link>
                                <PenNote variant="curl-left" className="hh-note hh-note--me" delay={760}>that&rsquo;s me.</PenNote>
                            </p>
                            <p className="hh__roles">
                                <Pointer cat="full" className="hh-role hh-role--full" onLink={onLink} onPick={onPick}>Full-stack developer</Pointer>
                                <Pointer cat="ai" className="hh-role hh-role--ai" onLink={onLink} onPick={onPick}>AI &amp; machine learning</Pointer>
                                <PenNote variant="reach-up" className="hh-note hh-note--see" delay={880} fine="see what i build." coarse="tap to see what i build." />
                            </p>
                        </div>

                        <p className="hh__lede">
                            I&rsquo;m a BCA student in Lucknow. I build{' '}
                            <Pointer cat="full" className="hh-phrase" onLink={onLink} onPick={onPick}>software people can use</Pointer>,
                            learn{' '}
                            <Pointer cat="ai" className="hh-phrase" onLink={onLink} onPick={onPick}>how machines learn</Pointer>,
                            and{' '}
                            <Pointer cat="notes" className="hh-phrase" onLink={onLink} onPick={onPick}>write down what I figure out</Pointer>.
                        </p>

                        <div className="hh__actions">
                            <Button to="/projects" arrow className="hh-cta">Explore my work</Button>
                            <span className="hh__shortcut">
                                <TextLink to="/recruiter" className="hh__recruiter">Recruiter view</TextLink>
                                <PenNote variant="hook-up" className="hh-note hh-note--route" delay={1020}>the shorter route.</PenNote>
                            </span>
                        </div>
                    </div>

                    <Atlas
                        atlas={ATLAS}
                        cat={cat}
                        previewKey={previewKey}
                        onSelect={select}
                        onPreview={preview}
                        hintMuted={engaged}
                        marked={link?.cat || null}
                    />
                </div>

                <dl className="hh__strip">
                    <div>
                        <dt>Studying</dt>
                        <dd>BCA, BBD University</dd>
                    </div>
                    {LATEST ? (
                        <div>
                            <dt>Experience</dt>
                            <dd>
                                <span>Full-stack developer intern, {LATEST.organization}</span>
                                <span className="hh__strip-sub">{LATEST.dateLabel.replace(' - ', ' to ')} · {LATEST.status.toLowerCase()}</span>
                            </dd>
                        </div>
                    ) : null}
                    <div>
                        <dt>Contact</dt>
                        <dd><CopyEmail /></dd>
                    </div>
                    <div>
                        <dt>Elsewhere</dt>
                        <dd className="hh__links">
                            <TextLink href={siteStatus.links.github} external>GitHub</TextLink>
                            <TextLink href={siteStatus.links.linkedin} external>LinkedIn</TextLink>
                            <TextLink href={siteStatus.resumeUrl} external>Résumé</TextLink>
                        </dd>
                    </div>
                </dl>
            </div>
        </section>
    )
}

export default HomeHero
