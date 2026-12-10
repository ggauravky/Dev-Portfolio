// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Recruiter view (/recruiter, D-158, V2 in D-161): an editorial engineering
// dossier. One page a recruiter can scan in under a minute (introduction,
// current role, strongest projects, grouped skills) and read deeper where it
// matters (project details, full experience, certifications).
// Facts come from the existing data files through src/lib/recruiter.js; the
// selection and order are in src/data/recruiterData.js.
//
// The header bar, the section index and the introduction are also painted by
// the static route shell (scripts/route-shells.js, recruiterShell) before any
// JS: keep the two in step, so React's first commit swaps in place (CLS 0).
//
// Controls share one small system (Recruiter.css "Controls"): .rv-btn
// (primary / secondary surfaces) and .rv-link (editorial text links).
// Motion: the introduction settles in, sections reveal (Reveal), the index
// mark travels between sections; disclosures open in place. Reduced motion:
// all of it is instant.
//
// Mobile is its own reading order, not the desktop stacked: the essentials
// stay on screen and the long parts (later summary paragraphs, project
// details, older achievements, certifications) sit behind MobileMore
// disclosures, which are always open from 768px and in print.

import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { RECRUITER_MOTION, playEnter, prefersReducedMotion } from '../lib/motion'
import { RECRUITER_SECTIONS } from '../data/recruiterData'
import {
    RECRUITER_ACHIEVEMENT_ENTRIES,
    RECRUITER_CERTIFICATION_ENTRIES,
    RECRUITER_CONTACT,
    RECRUITER_EDUCATION,
    RECRUITER_EXPERIENCE_GROUPS,
    RECRUITER_INTRO,
    RECRUITER_NOTES,
    RECRUITER_PROFILE_ENTRIES,
    RECRUITER_PROJECT_ENTRIES,
    RECRUITER_SKILL_GROUPS,
    RECRUITER_SUMMARY,
} from '../lib/recruiter'
import { siteStatus } from '../data/siteStatus'
import { splitPipeline } from '../lib/projects'
import { variantSrcSet } from '../lib/imageVariants'
import Arch from '../components/Arch'
import Reveal from '../components/Reveal'
import RvIcon from '../components/recruiter/RvIcon'
import { LiveDot } from '../components/ui'
import './Recruiter.css'

const SHOT_WIDTHS = [480, 768, 1200]
const SEO = staticSeo('/recruiter')
const pad = (n) => String(n).padStart(2, '0')
const SECTION_NO = Object.fromEntries(RECRUITER_SECTIONS.map((s, i) => [s.id, pad(i + 1)]))
const SHARE_URL = 'https://ggauravky.vercel.app/recruiter'
const SHARE_TITLE = 'Gaurav Kumar Yadav — Recruiter view'
// Achievements shown before "Show all" on a phone.
const MOBILE_ACHIEVEMENTS = 4

// Opened directly: the static shell already played the opening (Recruiter.css),
// so React's copy must not replay it. Read once, before React replaces the shell.
let bootedFromShell = typeof document !== 'undefined' && document.getElementById('route-shell') != null

const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth')

/* ── Controls ───────────────────────────────────────────── */

/**
 * An editorial text link: an underline drawn in from the left on hover and an
 * arrow that steps in its direction. Internal routes use the router.
 */
function RvLink({ to, href, external = false, arrow, children, className = '', ...rest }) {
    const icon = arrow || (external ? 'external' : null)
    const inner = (
        <>
            <span className="rv-link__label">{children}</span>
            {icon ? <RvIcon name={icon === 'external' ? 'external' : 'arrow'} size={14} className="rv-icon rv-link__arrow" /> : null}
            {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
        </>
    )
    const cls = `rv-link${icon ? ` rv-link--${icon}` : ''} ${className}`.trim()
    if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>
    return (
        <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
            {inner}
        </a>
    )
}

RvLink.propTypes = {
    to: PropTypes.string,
    href: PropTypes.string,
    external: PropTypes.bool,
    arrow: PropTypes.oneOf(['external', 'arrow']),
    children: PropTypes.node.isRequired,
    className: PropTypes.string,
}

/**
 * Copies text. The async Clipboard API first; where it is missing or refused
 * (an insecure context, an old WebView), a hidden textarea and execCommand.
 * Resolves true only when the text really reached the clipboard.
 */
async function copyText(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch { /* fall through */ }
    try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
        document.body.append(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
    } catch {
        return false
    }
}

/**
 * idle → done → idle after a hold (or error, shorter). One timer, reset by
 * every press, so rapid presses never stack confirmations or flicker.
 */
function useCopy(text, { done = 'Copied', fail = "Couldn't copy" } = {}) {
    const [state, setState] = useState('idle')
    const [announce, setAnnounce] = useState('')
    const timer = useRef(0)
    useEffect(() => () => window.clearTimeout(timer.current), [])
    const run = async () => {
        const ok = await copyText(typeof text === 'function' ? text() : text)
        window.clearTimeout(timer.current)
        setState(ok ? 'done' : 'error')
        setAnnounce(ok ? done : `${fail}. ${typeof text === 'function' ? text() : text}`)
        if (!ok) toast.error(`${fail}. Select and copy it instead: ${typeof text === 'function' ? text() : text}`)
        timer.current = window.setTimeout(() => setState('idle'), ok ? RECRUITER_MOTION.confirmHold : 1600)
        return ok
    }
    return [state, run, announce]
}

/** An icon that turns into a tick (drawn in) while its control is confirming. */
function SwapIcon({ name, size = 16 }) {
    return (
        <span className="rv-swapicon" aria-hidden="true">
            <RvIcon name={name} size={size} className="rv-icon rv-swapicon__a" />
            <RvIcon name="check" size={size} className="rv-icon rv-swapicon__b" />
        </span>
    )
}

SwapIcon.propTypes = { name: PropTypes.string.isRequired, size: PropTypes.number }

/** A secondary button that copies `text`, confirming in place. */
function CopyButton({ text, label, doneLabel = 'Copied', srLabel, className = '' }) {
    const [state, run, announce] = useCopy(text, { done: `${doneLabel}` })
    return (
        <button type="button" className={`rv-btn rv-btn--secondary rv-btn--sm rv-copy ${className}`.trim()} data-state={state} onClick={run} aria-label={srLabel}>
            <SwapIcon name="copy" size={14} />
            <span className="rv-copy__label">
                <span className="rv-copy__text rv-copy__text--idle">{label}</span>
                <span className="rv-copy__text rv-copy__text--done" aria-hidden="true">{state === 'error' ? 'Try again' : doneLabel}</span>
            </span>
            <span className="sr-only" role="status" aria-live="polite">{announce}</span>
        </button>
    )
}

CopyButton.propTypes = {
    text: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    doneLabel: PropTypes.string,
    srLabel: PropTypes.string,
    className: PropTypes.string,
}

/**
 * A disclosure body (D-162). Height, opacity and a short settle are one CSS
 * transition (grid rows 0fr ↔ 1fr), so a press mid-flight simply reverses it:
 * no measuring, no flicker, no jump. Closed content is inert and, once the
 * close has played, invisible to assistive tech.
 */
function Collapse({ open, id, className = '', children }) {
    return (
        <div id={id} className={`rv-collapse ${className}`.trim()} data-open={open ? '' : undefined} inert={open ? undefined : ''}>
            <div className="rv-collapse__inner">{children}</div>
        </div>
    )
}

Collapse.propTypes = { open: PropTypes.bool, id: PropTypes.string, className: PropTypes.string, children: PropTypes.node }

const WIDE_QUERY = '(min-width: 768px)'
/** True from 768px: phone-only disclosures are simply open there. */
function useWide() {
    const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(WIDE_QUERY).matches)
    useEffect(() => {
        const mql = window.matchMedia(WIDE_QUERY)
        const on = () => setWide(mql.matches)
        mql.addEventListener('change', on)
        return () => mql.removeEventListener('change', on)
    }, [])
    return wide
}

/**
 * Phone-only disclosure. Below 768px the content waits behind a toggle;
 * from 768px (and in print) it is simply shown and the toggle is not rendered
 * visible (CSS), so desktop reading is never interrupted.
 */
function MobileMore({ label, lessLabel = 'Show less', children, className = '' }) {
    const [open, setOpen] = useState(false)
    const wide = useWide()
    const id = useId()
    return (
        <div className={`rv-mm ${className}`.trim()} data-open={open ? '' : undefined}>
            <Collapse id={id} open={open || wide} className="rv-mm__body">{children}</Collapse>
            <button
                type="button"
                className="rv-btn rv-btn--secondary rv-btn--sm rv-mm__toggle"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((v) => !v)}
            >
                <span>{open ? lessLabel : label}</span>
                <RvIcon name="plus" size={14} className="rv-icon rv-btn__plus" />
            </button>
        </div>
    )
}

MobileMore.propTypes = {
    label: PropTypes.string.isRequired,
    lessLabel: PropTypes.string,
    children: PropTypes.node,
    className: PropTypes.string,
}

/* ── Header bar ─────────────────────────────────────────── */

function RecruiterBar() {
    // idle → done (copied / shared) → idle. The label swap is a crossfade in a
    // fixed-width stack, so the bar never reflows.
    const [state, setState] = useState('idle')
    const [announce, setAnnounce] = useState('')
    const timer = useRef(0)
    const toolsRef = useRef(null)
    useEffect(() => () => window.clearTimeout(timer.current), [])
    // A client-side arrival: the actions settle in one beat after the bar.
    useEffect(() => {
        if (bootedFromShell || !toolsRef.current) return
        playEnter(toolsRef.current, { delay: 80 })
    }, [])

    const confirm = (message) => {
        setState('done')
        setAnnounce(message)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState('idle'), RECRUITER_MOTION.confirmHold)
    }

    const share = async () => {
        // Native share where a share sheet is the norm (touch devices);
        // elsewhere, copy the link.
        const coarse = window.matchMedia?.('(pointer: coarse)').matches
        if (coarse && navigator.share) {
            try {
                await navigator.share({ title: SHARE_TITLE, url: SHARE_URL })
                confirm('Profile shared')
                return
            } catch (error) {
                if (error?.name === 'AbortError') return
                // A share sheet that fails falls through to copying.
            }
        }
        if (await copyText(SHARE_URL)) {
            confirm('Link copied to clipboard')
        } else {
            // No false success: the label stays, the link is shown instead.
            setAnnounce(`Couldn't copy. The link is ${SHARE_URL}`)
            toast.error(`Couldn't copy. The link is ${SHARE_URL}`)
        }
    }

    return (
        <div className="rv-bar page-wrap">
            <Link to="/" className="rv-back">
                <RvIcon name="back" className="rv-icon rv-back__icon" />
                <span>Back<span className="rv-back__more"> to portfolio</span></span>
            </Link>
            <p className="rv-bar__label">Recruiter view</p>
            <div ref={toolsRef} className="rv-bar__tools">
                <button type="button" className="rv-btn rv-btn--secondary rv-btn--tool rv-share" data-state={state} onClick={share} aria-label="Share profile link">
                    <SwapIcon name="share" />
                    <span className="rv-btn__text rv-share__swap">
                        <span className="rv-share__face rv-share__face--idle">Share profile</span>
                        <span className="rv-share__face rv-share__face--done" aria-hidden="true">Link copied</span>
                    </span>
                </button>
                <button type="button" className="rv-btn rv-btn--secondary rv-btn--tool" onClick={() => window.print()} aria-label="Print or save as PDF">
                    <RvIcon name="print" /><span className="rv-btn__text">Print / Save as PDF</span>
                </button>
                <a className="rv-btn rv-btn--primary" href={siteStatus.resumeUrl} target="_blank" rel="noopener noreferrer" aria-label="Resume (PDF, opens in a new tab)">
                    <RvIcon name="file" /><span>Resume</span>
                </a>
                <span className="sr-only" role="status" aria-live="polite">{announce}</span>
            </div>
        </div>
    )
}

/* ── Section index ──────────────────────────────────────── */

function SectionNav() {
    const [active, setActive] = useState(RECRUITER_SECTIONS[0].id)
    const navRef = useRef(null)
    const indRef = useRef(null)
    // While a click (or a hash jump) scrolls the page, the target stays current.
    const lockRef = useRef(0)

    // The current section is the last one whose top has passed a reading line
    // a third of the way down the viewport; at the very bottom, the last one.
    // Derived from positions on every (rAF-batched) scroll, so fast, reverse,
    // restored and back/forward scrolling all land on the right item.
    useEffect(() => {
        const sections = RECRUITER_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean)
        let frame = 0
        const compute = () => {
            frame = 0
            if (Date.now() < lockRef.current) return
            const line = window.innerHeight * 0.32
            let current = sections[0]?.id
            for (const el of sections) {
                if (el.getBoundingClientRect().top - line <= 0) current = el.id
                else break
            }
            const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
            if (atEnd) current = sections.at(-1)?.id
            if (current) setActive(current)
        }
        const schedule = () => { if (!frame) frame = requestAnimationFrame(compute) }
        // A finished programmatic scroll releases the lock early.
        const release = () => { lockRef.current = 0; schedule() }
        const onHash = () => {
            const id = window.location.hash.slice(1)
            if (RECRUITER_SECTIONS.some((s) => s.id === id)) {
                setActive(id)
                lockRef.current = Date.now() + 1200
            }
        }
        compute()
        onHash()
        window.addEventListener('scroll', schedule, { passive: true })
        window.addEventListener('resize', schedule)
        window.addEventListener('scrollend', release)
        window.addEventListener('hashchange', onHash)
        window.addEventListener('popstate', schedule)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', schedule)
            window.removeEventListener('resize', schedule)
            window.removeEventListener('scrollend', release)
            window.removeEventListener('hashchange', onHash)
            window.removeEventListener('popstate', schedule)
        }
    }, [])

    // The indicator: one element, moved (and on the strip, sized) with
    // transform only. The rail's rows are all one height, so there it only
    // travels; the strip's items differ, so there it also scales.
    const place = useCallback((instant = false) => {
        const nav = navRef.current
        const ind = indRef.current
        const link = nav?.querySelector(`[data-section="${active}"]`)
        if (!nav || !ind || !link) return
        if (instant) ind.style.transition = 'none'
        const vertical = window.matchMedia('(min-width: 1024px)').matches
        if (vertical) {
            ind.style.transform = `translate3d(0, ${link.offsetTop}px, 0)`
        } else {
            ind.style.transform = `translate3d(${link.offsetLeft}px, 0, 0) scaleX(${link.offsetWidth})`
            // Keep the current item in view in the sideways strip.
            const scroller = nav.querySelector('.rv-nav__scroll')
            const left = link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2
            scroller.scrollTo({ left, behavior: instant ? 'auto' : scrollBehavior() })
        }
        if (instant) {
            void ind.offsetWidth
            ind.style.transition = ''
        }
        ind.dataset.ready = ''
    }, [active])

    // First placement lands without travelling; later ones animate.
    const placedRef = useRef(false)
    useLayoutEffect(() => {
        place(!placedRef.current)
        placedRef.current = true
    }, [place])
    useEffect(() => {
        const onResize = () => place(true)
        window.addEventListener('resize', onResize)
        // Fonts change the item widths once they swap in.
        document.fonts?.ready.then(() => place(true)).catch(() => {})
        return () => window.removeEventListener('resize', onResize)
    }, [place])

    const go = (event, id) => {
        event.preventDefault()
        const target = document.getElementById(id)
        if (!target) return
        setActive(id)
        lockRef.current = Date.now() + 1200
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
        target.querySelector('h1, h2')?.focus({ preventScroll: true })
        window.history.replaceState(window.history.state, '', `#${id}`)
    }

    return (
        <nav ref={navRef} className="rv-nav" aria-label="Recruiter view sections">
            <div className="rv-nav__scroll">
                <div className="rv-nav__track">
                    <span ref={indRef} className="rv-nav__ind" aria-hidden="true" />
                    <ol className="rv-nav__list">
                        {RECRUITER_SECTIONS.map((s, i) => (
                            <li key={s.id}>
                                <a
                                    href={`#${s.id}`}
                                    className="rv-nav__link"
                                    data-section={s.id}
                                    aria-current={active === s.id ? 'true' : undefined}
                                    onClick={(event) => go(event, s.id)}
                                >
                                    <span className="rv-nav__no">{pad(i + 1)}</span>
                                    <span className="rv-nav__label">{s.label}</span>
                                </a>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </nav>
    )
}

/* ── Shared section shell ───────────────────────────────── */

/**
 * Copy a direct link to a section (D-162). Revealed with the heading on hover
 * or keyboard focus; on touch screens always shown, quietly. The press also
 * puts the section in the address bar, so the link is visible as well.
 */
function SectionAnchor({ id, title }) {
    const [state, run, announce] = useCopy(() => `${SHARE_URL}#${id}`, { done: `Link to ${title} copied` })
    const copy = async () => {
        if (await run()) window.history.replaceState(window.history.state, '', `#${id}`)
    }
    return (
        <button type="button" className="rv-anchor" data-state={state} onClick={copy} aria-label={`Copy link to the ${title} section`}>
            <SwapIcon name="link" size={16} />
            <span className="rv-anchor__tip" aria-hidden="true">{state === 'error' ? "Couldn't copy" : state === 'done' ? 'Link copied' : 'Copy link'}</span>
            <span className="sr-only" role="status" aria-live="polite">{announce}</span>
        </button>
    )
}

SectionAnchor.propTypes = { id: PropTypes.string.isRequired, title: PropTypes.string.isRequired }

function Section({ id, title, dek, children }) {
    return (
        <section id={id} className="rv-sec" aria-labelledby={`${id}-title`}>
            <Reveal className="rv-sec__inner">
                <header className="rv-sec__head">
                    <span className="rv-h2__no" aria-hidden="true">{SECTION_NO[id]}</span>
                    <div className="rv-sec__titlerow">
                        <h2 id={`${id}-title`} className="rv-h2" tabIndex={-1}>{title}</h2>
                        <SectionAnchor id={id} title={title} />
                    </div>
                    {dek ? <p className="rv-dek">{dek}</p> : null}
                </header>
                {children}
            </Reveal>
        </section>
    )
}

Section.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    dek: PropTypes.string,
    children: PropTypes.node,
}

/* ── 01 Introduction ────────────────────────────────────── */

function Intro() {
    const factsRef = useRef(null)
    const linksRef = useRef(null)
    const portraitRef = useRef(null)
    const statusRef = useRef(null)
    // The introduction settles in after the page arrives: portrait, status,
    // facts, then actions, a beat apart. The h1 and role line are the LCP
    // candidates and never move or fade.
    useEffect(() => {
        if (bootedFromShell) {
            bootedFromShell = false
            return
        }
        const step = RECRUITER_MOTION.stagger
        playEnter(portraitRef.current, { delay: 120 })
        playEnter(statusRef.current, { delay: 120 + step })
        playEnter(factsRef.current, { delay: 120 + step * 2 })
        playEnter(linksRef.current, { delay: 120 + step * 3 })
    }, [])

    const i = RECRUITER_INTRO
    return (
        <section id="rv-intro" className="rv-sec rv-intro" aria-labelledby="rv-intro-title">
            <div className="rv-intro__head">
                <p className="rv-kicker"><span aria-hidden="true">{SECTION_NO['rv-intro']}</span> Introduction</p>
                <h1 id="rv-intro-title" className="rv-name" tabIndex={-1}>{i.name}</h1>
                <p className="rv-role">{i.designation}</p>
                {i.availability ? (
                    <p ref={statusRef} className="rv-status">
                        {i.availability.available ? <LiveDot className="rv-dot" /> : null}
                        <span>{i.availability.label}</span>
                    </p>
                ) : null}
            </div>
            <figure ref={portraitRef} className="rv-portrait">
                <Arch>
                    <picture>
                        <source type="image/webp" srcSet={i.portrait.webp} sizes="(min-width: 1024px) 232px, (min-width: 768px) 200px, 96px" />
                        <img src={i.portrait.src} alt={i.portrait.alt} width="640" height="800" decoding="async" fetchPriority="high" />
                    </picture>
                </Arch>
            </figure>
            <div className="rv-intro__body">
                <dl ref={factsRef} className="rv-facts">
                    <div className="rv-fact">
                        <dt>Current role</dt>
                        <dd>{i.currentRole}<span className="rv-fact__sub">{i.currentSince}</span></dd>
                    </div>
                    <div className="rv-fact">
                        <dt>Education</dt>
                        <dd>{i.education}<span className="rv-fact__sub">{i.graduation}</span></dd>
                    </div>
                    <div className="rv-fact">
                        <dt>Location</dt>
                        <dd>{i.location}</dd>
                    </div>
                    <div className="rv-fact">
                        <dt>Looking for</dt>
                        <dd>{i.roles}</dd>
                    </div>
                    <div className="rv-fact rv-fact--wide">
                        <dt>Core stack</dt>
                        <dd className="rv-fact__stack">{i.coreStack}</dd>
                    </div>
                </dl>
                <div ref={linksRef} className="rv-intro__links">
                    <a className="rv-btn rv-btn--primary" href={RECRUITER_CONTACT.resumeUrl} target="_blank" rel="noopener noreferrer">
                        <RvIcon name="file" /><span>View resume</span>
                        <span className="sr-only"> (PDF, opens in a new tab)</span>
                    </a>
                    <a className="rv-btn rv-btn--secondary" href={`mailto:${RECRUITER_CONTACT.email}`}>
                        <RvIcon name="mail" /><span>Email</span>
                    </a>
                    <RvLink href={siteStatus.links.github} external>GitHub</RvLink>
                    <RvLink href={siteStatus.links.linkedin} external>LinkedIn</RvLink>
                </div>
            </div>
        </section>
    )
}

/* ── 04 Project entry ───────────────────────────────────── */

function ProjectMeta({ project, className = '' }) {
    const team = /solo/i.test(project.role) && /solo/i.test(project.type) ? null : project.type
    return (
        <div className={`rv-pmeta ${className}`.trim()}>
            <p className="rv-pmeta__line">
                <span>{project.role}</span>
                {team ? <span>{team}</span> : null}
                <span>{project.categories.join(' / ')}</span>
            </p>
            <p className="rv-stack"><span className="sr-only">Stack: </span>{project.stack.join(' · ')}</p>
            {project.event ? (
                <p className="rv-outcome">
                    <span className="rv-outcome__label">Outcome</span>
                    {project.event.outcome} <span className="rv-outcome__src">{project.event.title}, {project.event.date}.</span>
                </p>
            ) : null}
        </div>
    )
}

ProjectMeta.propTypes = { project: PropTypes.object.isRequired, className: PropTypes.string }

function ProjectEntry({ project, index, lead = false }) {
    const detailsId = useId()
    const [open, setOpen] = useState(false)
    const toggle = () => setOpen((v) => !v)

    const steps = splitPipeline(project.architecture)
    const titleId = `${detailsId}-title`

    return (
        <li className={`rv-project${lead ? ' rv-project--lead' : ''}`} data-open={open ? '' : undefined} aria-labelledby={titleId}>
            <div className="rv-project__head">
                <p className="rv-project__no" aria-hidden="true">{pad(index + 1)}</p>
                <div className="rv-project__main">
                    {lead ? <p className="rv-project__flag">Featured</p> : null}
                    <h3 id={titleId} className="rv-project__title">{project.title}</h3>
                    <p className="rv-project__summary">{project.focus || project.summary}</p>
                    <ProjectMeta project={project} className="rv-pmeta--head" />
                    <div className="rv-project__links">
                        <RvLink to={project.links.caseStudy} arrow="arrow">Case study</RvLink>
                        {project.links.demo ? <RvLink href={project.links.demo} external>Live demo</RvLink> : null}
                        {project.links.source ? <RvLink href={project.links.source} external>Source</RvLink> : null}
                        <button
                            type="button"
                            className="rv-btn rv-btn--secondary rv-btn--sm rv-more"
                            aria-expanded={open}
                            aria-controls={detailsId}
                            onClick={toggle}
                        >
                            <span>{open ? 'Hide details' : 'Technical details'}</span>
                            <RvIcon name="plus" size={14} className="rv-icon rv-btn__plus" />
                        </button>
                    </div>
                </div>
                {project.image ? (
                    <figure className="rv-shot">
                        <picture>
                            <source type="image/avif" srcSet={variantSrcSet(project.image, 'avif', SHOT_WIDTHS)} sizes={lead ? '(min-width: 1024px) 520px, 100vw' : '(min-width: 1024px) 280px, 100vw'} />
                            <source type="image/webp" srcSet={variantSrcSet(project.image, 'webp', SHOT_WIDTHS)} sizes={lead ? '(min-width: 1024px) 520px, 100vw' : '(min-width: 1024px) 280px, 100vw'} />
                            {/* No PNG/JPEG tiers (D-159): the optimised original is the fallback. */}
                            <img src={project.image} alt={`Screenshot of ${project.title}`} width="768" height="480" loading="lazy" decoding="async" />
                        </picture>
                    </figure>
                ) : null}
            </div>
            <Collapse id={detailsId} open={open} className="rv-details">
                <div className="rv-details__grid">
                    <ProjectMeta project={project} className="rv-pmeta--details rv-detail--wide" />
                    {project.focus ? (
                        <div className="rv-detail rv-detail--wide">
                            <h4>Overview</h4>
                            <p>{project.summary}</p>
                        </div>
                    ) : null}
                    <div className="rv-detail">
                        <h4>Problem</h4>
                        <p>{project.problem}</p>
                    </div>
                    <div className="rv-detail">
                        <h4>Solution</h4>
                        <p>{project.solution}</p>
                    </div>
                    <div className="rv-detail rv-detail--wide">
                        <h4>Architecture</h4>
                        {steps.length ? (
                            <ol className="rv-pipeline">
                                {steps.map((s) => <li key={s}>{s}</li>)}
                            </ol>
                        ) : <p>{project.architecture}</p>}
                    </div>
                    {project.decisions.length ? (
                        <div className="rv-detail rv-detail--wide">
                            <h4>Key decisions and lessons</h4>
                            <ul className="rv-bullets">
                                {project.decisions.map((d) => <li key={d}>{d}</li>)}
                                {project.lessons.map((d) => <li key={d}>{d}</li>)}
                            </ul>
                        </div>
                    ) : null}
                </div>
            </Collapse>
        </li>
    )
}

ProjectEntry.propTypes = {
    project: PropTypes.object.isRequired,
    index: PropTypes.number.isRequired,
    lead: PropTypes.bool,
}

/* ── 05 Skills, backed by project evidence (D-162) ──────── */

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** The evidence behind one skill: the projects (and notes) that use it. */
function Evidence({ skill, onClose }) {
    const more = skill.total - skill.evidence.length
    return (
        <div className="rv-evidence" key={skill.id}>
            <div className="rv-evidence__head">
                <p className="rv-evidence__title">
                    <span className="rv-evidence__skill">{skill.name}</span>
                    <span className="rv-evidence__count">
                        {skill.total ? `Used in ${plural(skill.total, 'project')}` : `Written about in ${plural(skill.notes.length, 'note')}`}
                        {more > 0 ? `, ${skill.evidence.length} shown` : ''}
                    </span>
                </p>
                <button type="button" className="rv-evidence__close" onClick={onClose} aria-label={`Close ${skill.name} evidence`}>
                    <RvIcon name="plus" size={16} className="rv-icon" />
                </button>
            </div>
            <ul className="rv-evidence__list">
                {skill.evidence.map((e) => (
                    <li key={e.slug}>
                        <Link to={e.to} className="rv-evidence__item">
                            <span className="rv-evidence__name">{e.label}</span>
                            {e.how ? <span className="rv-evidence__how">{e.how}</span> : <span className="rv-evidence__how rv-evidence__how--stack">Listed in the project&apos;s stack.</span>}
                            <RvIcon name="arrow" size={14} className="rv-icon rv-evidence__arrow" />
                        </Link>
                    </li>
                ))}
                {skill.notes.map((n) => (
                    <li key={n.to}>
                        <Link to={n.to} className="rv-evidence__item">
                            <span className="rv-evidence__name">{n.label}</span>
                            <span className="rv-evidence__how">Engineering note.</span>
                            <RvIcon name="arrow" size={14} className="rv-icon rv-evidence__arrow" />
                        </Link>
                    </li>
                ))}
            </ul>
            {more > 0 ? <p className="rv-evidence__more"><RvLink to="/projects" arrow="arrow">{`${more} more on the projects page`}</RvLink></p> : null}
        </div>
    )
}

Evidence.propTypes = { skill: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired }

/**
 * One category. Skills with evidence are toggle buttons; the rest stay plain
 * text (listed on the owner's word). The panel keeps showing the last skill
 * while it closes, so it never empties mid-animation. Memoised: choosing a
 * skill re-renders only the groups whose selection changed.
 */
const SkillGroup = memo(function SkillGroup({ group, selected, onSelect }) {
    const lastRef = useRef(null)
    if (selected) lastRef.current = selected
    const shown = group.skills.find((s) => s.id === lastRef.current)
    const panelId = `${group.id}-evidence`
    const close = useCallback(() => {
        onSelect(null)
        document.querySelector(`[data-skill="${lastRef.current}"]`)?.focus({ preventScroll: true })
    }, [onSelect])
    const onKeyDown = (event) => { if (event.key === 'Escape' && selected) close() }
    return (
        <div className="rv-skills__group" data-open={selected ? '' : undefined} onKeyDown={onKeyDown}>
            <h3 className="rv-skills__title">{group.title}</h3>
            <ul className="rv-skills__list">
                {group.skills.map((s) => (
                    <li key={s.id}>
                        {s.total || s.notes.length ? (
                            <button
                                type="button"
                                className="rv-skill"
                                data-skill={s.id}
                                aria-pressed={selected === s.id}
                                aria-controls={panelId}
                                onClick={() => onSelect(selected === s.id ? null : s.id)}
                            >
                                {s.name}
                                <span className="rv-skill__n" aria-hidden="true">{s.total || s.notes.length}</span>
                                <span className="sr-only">{`, ${s.total ? plural(s.total, 'project') : plural(s.notes.length, 'note')}`}</span>
                            </button>
                        ) : <span className="rv-skill rv-skill--plain">{s.name}</span>}
                    </li>
                ))}
            </ul>
            <Collapse id={panelId} open={Boolean(selected)} className="rv-evidence-wrap">
                {shown ? <Evidence skill={shown} onClose={close} /> : null}
            </Collapse>
            {group.projects.length ? (
                <p className="rv-skills__uses rv-print-only">
                    <span className="rv-skills__label">Used in</span>
                    {group.projects.map((l) => l.label).join(', ')}
                </p>
            ) : null}
        </div>
    )
})

SkillGroup.propTypes = { group: PropTypes.object.isRequired, selected: PropTypes.string, onSelect: PropTypes.func.isRequired }

function SkillsExplorer() {
    // One skill open at a time across the section.
    const [selected, setSelected] = useState(null)
    return (
        <div className="rv-skills">
            {RECRUITER_SKILL_GROUPS.map((g) => (
                <SkillGroup
                    key={g.id}
                    group={g}
                    selected={g.skills.some((s) => s.id === selected) ? selected : null}
                    onSelect={setSelected}
                />
            ))}
        </div>
    )
}

/* ── Rows ───────────────────────────────────────────────── */

/** A timeline entry: date, a node on the rail, then the entry. */
function TimelineItem({ date, current = false, title, org, level = 4, children }) {
    const Heading = `h${level}`
    return (
        <li className="rv-tl__item" data-current={current ? '' : undefined}>
            <p className="rv-tl__date">
                {current ? <span className="rv-now">Now</span> : null}
                <span>{date}</span>
            </p>
            <span className="rv-tl__node" aria-hidden="true" />
            <div className="rv-tl__body">
                <Heading className="rv-tl__title">{title}</Heading>
                <p className="rv-tl__org">{org}</p>
                {children}
            </div>
        </li>
    )
}

TimelineItem.propTypes = {
    date: PropTypes.string.isRequired,
    current: PropTypes.bool,
    title: PropTypes.string.isRequired,
    org: PropTypes.string.isRequired,
    level: PropTypes.oneOf([3, 4]),
    children: PropTypes.node,
}

function LedgerRow({ entry }) {
    return (
        <li className="rv-ledger__row">
            <span className="rv-ledger__date">{entry.date}</span>
            <span className="rv-ledger__body">
                <span className="rv-ledger__title">{entry.title}</span>
                <span className="rv-ledger__org">{entry.org}{entry.note ? ` · ${entry.note}` : ''}</span>
            </span>
            <span className="rv-ledger__link">
                {entry.link ? <RvLink href={entry.link.href} external className="rv-link--muted">{entry.link.label}</RvLink> : null}
            </span>
        </li>
    )
}

LedgerRow.propTypes = { entry: PropTypes.object.isRequired }

/* ── Page ───────────────────────────────────────────────── */

function Recruiter() {
    useSEO({ ...SEO })
    const [lead, ...rest] = RECRUITER_PROJECT_ENTRIES
    const [firstAchievements, moreAchievements] = [
        RECRUITER_ACHIEVEMENT_ENTRIES.slice(0, MOBILE_ACHIEVEMENTS),
        RECRUITER_ACHIEVEMENT_ENTRIES.slice(MOBILE_ACHIEVEMENTS),
    ]
    const [summaryLead, ...summaryRest] = RECRUITER_SUMMARY

    return (
        <main className="rv">
            <RecruiterBar />
            <div className="rv-layout page-wrap">
                <SectionNav />
                <div className="rv-body">
                    <Intro />

                    <Section id="rv-summary" title="Summary">
                        <div className="rv-prose">
                            <p className="rv-prose__lead">{summaryLead}</p>
                            <MobileMore label="Read the full summary">
                                {summaryRest.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
                            </MobileMore>
                        </div>
                    </Section>

                    <Section id="rv-experience" title="Experience and leadership">
                        {RECRUITER_EXPERIENCE_GROUPS.map((g) => (
                            <div key={g.id} className="rv-group">
                                <h3 className="rv-h3">{g.title}</h3>
                                <ol className="rv-tl">
                                    {g.entries.map((e) => (
                                        <TimelineItem key={e.id} date={e.dates} current={e.current} title={e.title} org={`${e.org} · ${e.place}`}>
                                            <p className="rv-tl__text">{e.summary}</p>
                                            {e.focus.length ? <p className="rv-stack"><span className="sr-only">Tools: </span>{e.focus.join(' · ')}</p> : null}
                                        </TimelineItem>
                                    ))}
                                </ol>
                            </div>
                        ))}
                    </Section>

                    <Section
                        id="rv-projects"
                        title="Selected projects"
                        dek={`${RECRUITER_PROJECT_ENTRIES.length} case studies, strongest first. Each opens to its problem, architecture and key decisions.`}
                    >
                        <ol className="rv-projects">
                            <ProjectEntry project={lead} index={0} lead />
                            {rest.map((p, idx) => <ProjectEntry key={p.slug} project={p} index={idx + 1} />)}
                        </ol>
                        <p className="rv-more-link"><RvLink to="/projects" arrow="arrow">All projects</RvLink></p>
                    </Section>

                    <Section
                        id="rv-skills"
                        title="Technical skills"
                        dek="Grouped by area, with no self-rated levels. Choose a technology to see the projects that use it and how."
                    >
                        <SkillsExplorer />
                    </Section>

                    <Section id="rv-education" title="Education">
                        <ol className="rv-tl">
                            {RECRUITER_EDUCATION.map((e) => (
                                <TimelineItem key={e.id} level={3} date={e.dates || e.status} current={/progress/i.test(e.status || '')} title={e.title} org={`${e.org} · ${e.place}${e.dates ? ` · ${e.status}` : ''}`}>
                                    <p className="rv-tl__text">{e.notes}</p>
                                    {e.link ? <p className="rv-tl__links"><RvLink href={e.link.href} external>{e.link.label}</RvLink></p> : null}
                                </TimelineItem>
                            ))}
                        </ol>
                    </Section>

                    <Section id="rv-achievements" title="Achievements and certifications">
                        <h3 className="rv-h3">Hackathons and startup events</h3>
                        <ul className="rv-ledger">
                            {firstAchievements.map((a) => <LedgerRow key={a.id} entry={a} />)}
                        </ul>
                        <MobileMore label={`Show ${moreAchievements.length} more and certifications`}>
                            {moreAchievements.length ? (
                                <ul className="rv-ledger rv-ledger--cont">
                                    {moreAchievements.map((a) => <LedgerRow key={a.id} entry={a} />)}
                                </ul>
                            ) : null}
                            <h3 className="rv-h3">Certifications and programmes</h3>
                            <ul className="rv-ledger">
                                {RECRUITER_CERTIFICATION_ENTRIES.map((a) => <LedgerRow key={a.id} entry={a} />)}
                            </ul>
                        </MobileMore>
                        <p className="rv-more-link"><RvLink to="/journey" arrow="arrow">Full journey</RvLink></p>
                    </Section>

                    <Section id="rv-notes" title="Engineering notes" dek="Published write-ups on system design and the engineering behind the projects.">
                        <ul className="rv-notes">
                            {RECRUITER_NOTES.map((n) => (
                                <li key={n.slug}>
                                    <Link to={`/blog/${n.slug}`} className="rv-note">
                                        <span className="rv-note__meta">
                                            <time dateTime={n.publishedDate}>{n.date}</time>
                                            <span>{n.readTime}</span>
                                        </span>
                                        <span className="rv-note__title">{n.title}</span>
                                        <span className="rv-note__excerpt">{n.excerpt}</span>
                                        <RvIcon name="arrow" size={16} className="rv-icon rv-note__arrow" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Section>

                    <Section id="rv-profiles" title="Profiles">
                        <ul className="rv-profiles">
                            {RECRUITER_PROFILE_ENTRIES.map((p) => (
                                <li key={p.label}>
                                    <a href={p.href} className="rv-profile" target="_blank" rel="noopener noreferrer">
                                        <span className="rv-profile__name">{p.label}</span>
                                        <span className="rv-profile__handle" translate="no">{p.handle}</span>
                                        <span className="rv-profile__note">{p.note}</span>
                                        <RvIcon name="external" size={16} className="rv-icon rv-profile__arrow" />
                                        <span className="sr-only"> (opens in a new tab)</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </Section>

                    <Section id="rv-contact" title="Resume and contact">
                        <div className="rv-contact">
                            <div className="rv-resume">
                                <span className="rv-resume__icon" aria-hidden="true"><RvIcon name="file" size={22} /></span>
                                <div className="rv-resume__text">
                                    <p className="rv-resume__title">Resume</p>
                                    <p className="rv-resume__meta">{RECRUITER_CONTACT.resumeMeta}. This page holds the same facts as accessible text.</p>
                                    <div className="rv-resume__actions">
                                        <a className="rv-btn rv-btn--primary" href={RECRUITER_CONTACT.resumeUrl} target="_blank" rel="noopener noreferrer">
                                            <span>Open resume</span><RvIcon name="external" size={14} className="rv-icon rv-btn__arrow" />
                                            <span className="sr-only"> (PDF, opens in a new tab)</span>
                                        </a>
                                        <a className="rv-btn rv-btn--secondary" href={RECRUITER_CONTACT.resumeUrl} download="Gaurav-Kumar-Yadav-Resume.pdf">
                                            <RvIcon name="download" /><span>Download PDF</span>
                                        </a>
                                    </div>
                                </div>
                            </div>
                            <dl className="rv-reach">
                                <div>
                                    <dt>Email</dt>
                                    <dd className="rv-reach__email">
                                        <RvLink href={`mailto:${RECRUITER_CONTACT.email}`} translate="no">{RECRUITER_CONTACT.email}</RvLink>
                                        <CopyButton text={RECRUITER_CONTACT.email} label="Copy" doneLabel="Copied" srLabel="Copy email address" />
                                    </dd>
                                </div>
                                <div>
                                    <dt>Hiring enquiry</dt>
                                    <dd>
                                        <RvLink href={RECRUITER_CONTACT.enquiry} arrow="arrow">Email with the subject “Hiring enquiry”</RvLink>
                                        <span className="rv-reach__or">or use the <Link to="/contact" className="rv-uses-link">contact form</Link></span>
                                    </dd>
                                </div>
                                <div>
                                    <dt>Based in</dt>
                                    <dd>Lucknow, Uttar Pradesh, India (IST, UTC+5:30)</dd>
                                </div>
                            </dl>
                        </div>
                    </Section>
                </div>
            </div>
        </main>
    )
}

export default Recruiter
