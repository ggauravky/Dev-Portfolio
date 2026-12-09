// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Recruiter view (/recruiter, D-158): an engineering dossier. One page that a
// recruiter can read top to bottom in a few minutes, share, or print to PDF.
// Facts come from the existing data files through src/lib/recruiter.js; the
// selection and order are in src/data/recruiterData.js.
//
// The header bar, the section index and the introduction are also painted by
// the static route shell (scripts/route-shells.js, recruiterShell) before any
// JS: keep the two in step, so React's first commit swaps in place (CLS 0).
//
// Motion moments (max 3): (1) the introduction settles in (portrait, facts,
// links; the h1 is never faded), (2) section reveals (Reveal), (3) the section
// index's sliding indicator. Project details open in place. Reduced motion:
// all of it is instant.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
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

const SHOT_WIDTHS = [480, 768]
import Arch from '../components/Arch'
import Reveal from '../components/Reveal'
import RvIcon from '../components/recruiter/RvIcon'
import { Button, LiveDot, TextLink } from '../components/ui'
import './Recruiter.css'

const SEO = staticSeo('/recruiter')
const pad = (n) => String(n).padStart(2, '0')
const SECTION_NO = Object.fromEntries(RECRUITER_SECTIONS.map((s, i) => [s.id, pad(i + 1)]))
const SHARE_URL = 'https://ggauravky.vercel.app/recruiter'
const SHARE_TITLE = 'Gaurav Kumar Yadav — Recruiter view'

// Opened directly: the static shell already played the opening (Recruiter.css),
// so React's copy must not replay it. Read once, before React replaces the shell.
let bootedFromShell = typeof document !== 'undefined' && document.getElementById('route-shell') != null

const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth')

/* ── Header bar ─────────────────────────────────────────── */

function RecruiterBar() {
    // idle → done (copied / shared) → idle. The label swap is a crossfade in a
    // fixed-width stack, so the bar never reflows.
    const [state, setState] = useState('idle')
    const [announce, setAnnounce] = useState('')
    const timer = useRef(0)
    useEffect(() => () => window.clearTimeout(timer.current), [])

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
            } catch (error) {
                if (error?.name !== 'AbortError') toast.error('Sharing failed. Copy the address bar link instead.')
            }
            return
        }
        try {
            await navigator.clipboard.writeText(SHARE_URL)
            confirm('Link copied to clipboard')
        } catch {
            toast.error(`Couldn't copy. The link is ${SHARE_URL}`)
        }
    }

    return (
        <div className="rv-bar page-wrap">
            <Link to="/" className="rv-back">
                <RvIcon name="back" />
                <span>Back<span className="rv-back__more"> to portfolio</span></span>
            </Link>
            <p className="rv-bar__label">Recruiter view</p>
            <div className="rv-bar__tools">
                <button type="button" className="rv-tool" data-state={state} onClick={share} aria-label="Share profile link">
                    <span className="rv-tool__swap">
                        <span className="rv-tool__face rv-tool__face--idle"><RvIcon name="share" /><span className="rv-tool__text">Share profile</span></span>
                        <span className="rv-tool__face rv-tool__face--done" aria-hidden="true"><RvIcon name="check" /><span className="rv-tool__text">Link ready</span></span>
                    </span>
                </button>
                <button type="button" className="rv-tool" onClick={() => window.print()} aria-label="Print or save as PDF">
                    <RvIcon name="print" /><span className="rv-tool__text">Print / Save as PDF</span>
                </button>
                <a className="rv-tool rv-tool--resume" href={siteStatus.resumeUrl} target="_blank" rel="noopener noreferrer" aria-label="Resume (PDF, opens in a new tab)">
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
    const lockRef = useRef(0)

    // The section whose heading crossed the upper third is current. While a
    // click is scrolling, the clicked one stays current.
    useEffect(() => {
        const sections = RECRUITER_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean)
        const visible = new Map()
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting)
            if (Date.now() < lockRef.current) return
            const first = RECRUITER_SECTIONS.find((s) => visible.get(s.id))
            if (first) setActive(first.id)
        }, { rootMargin: '-30% 0px -60% 0px' })
        sections.forEach((s) => io.observe(s))
        // The last section can be too short to reach the band: at the bottom, it is current.
        const onScroll = () => {
            if (Date.now() < lockRef.current) return
            const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
            if (atEnd) setActive(RECRUITER_SECTIONS.at(-1).id)
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            io.disconnect()
            window.removeEventListener('scroll', onScroll)
        }
    }, [])

    // The indicator: one element, moved and scaled with transform (no layout).
    const place = useCallback(() => {
        const nav = navRef.current
        const ind = indRef.current
        const link = nav?.querySelector(`[data-section="${active}"]`)
        if (!nav || !ind || !link) return
        const vertical = window.matchMedia('(min-width: 1024px)').matches
        if (vertical) {
            ind.style.transform = `translate3d(0, ${link.offsetTop}px, 0) scaleY(${link.offsetHeight})`
        } else {
            ind.style.transform = `translate3d(${link.offsetLeft}px, 0, 0) scaleX(${link.offsetWidth})`
            // Keep the current item in view in the horizontal strip.
            const scroller = nav.querySelector('.rv-nav__scroll')
            const left = link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2
            scroller.scrollTo({ left, behavior: scrollBehavior() })
        }
        ind.dataset.ready = ''
    }, [active])

    useLayoutEffect(() => { place() }, [place])
    useEffect(() => {
        window.addEventListener('resize', place)
        // Fonts change the item widths once they swap in.
        document.fonts?.ready.then(place).catch(() => {})
        return () => window.removeEventListener('resize', place)
    }, [place])

    const go = (event, id) => {
        event.preventDefault()
        const target = document.getElementById(id)
        if (!target) return
        setActive(id)
        lockRef.current = Date.now() + 900
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
        target.querySelector('h1, h2')?.focus({ preventScroll: true })
        window.history.replaceState(window.history.state, '', `#${id}`)
    }

    return (
        <nav ref={navRef} className="rv-nav" aria-label="Recruiter view sections">
            <div className="rv-nav__scroll">
                <div className="rv-nav__track">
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
                                    <span>{s.label}</span>
                                </a>
                            </li>
                        ))}
                    </ol>
                    <span ref={indRef} className="rv-nav__ind" aria-hidden="true" />
                </div>
            </div>
        </nav>
    )
}

/* ── Shared section shell ───────────────────────────────── */

function Section({ id, title, children }) {
    return (
        <section id={id} className="rv-sec" aria-labelledby={`${id}-title`}>
            <Reveal className="rv-sec__inner">
                <h2 id={`${id}-title`} className="rv-h2" tabIndex={-1}>
                    <span className="rv-h2__no" aria-hidden="true">{SECTION_NO[id]}</span>
                    {title}
                </h2>
                {children}
            </Reveal>
        </section>
    )
}

Section.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    children: PropTypes.node,
}

/* ── 01 Introduction ────────────────────────────────────── */

function Intro() {
    const factsRef = useRef(null)
    const linksRef = useRef(null)
    const portraitRef = useRef(null)
    // The introduction settles in after the page arrives: portrait, facts,
    // then links, a beat apart. The h1 and role line are the LCP candidates
    // and never move or fade.
    useEffect(() => {
        if (bootedFromShell) {
            bootedFromShell = false
            return
        }
        const step = RECRUITER_MOTION.stagger
        playEnter(portraitRef.current, { delay: 120 })
        playEnter(factsRef.current, { delay: 120 + step })
        playEnter(linksRef.current, { delay: 120 + step * 2 })
    }, [])

    const i = RECRUITER_INTRO
    return (
        <section id="rv-intro" className="rv-sec rv-intro" aria-labelledby="rv-intro-title">
            <div className="rv-intro__text">
                <p className="rv-kicker"><span aria-hidden="true">{SECTION_NO['rv-intro']}</span> Introduction</p>
                <h1 id="rv-intro-title" className="rv-name" tabIndex={-1}>{i.name}</h1>
                <p className="rv-role">{i.designation}</p>
                <dl ref={factsRef} className="rv-facts">
                    <div className="rv-fact">
                        <dt>Location</dt>
                        <dd>{i.location}</dd>
                    </div>
                    {i.availability ? (
                        <div className="rv-fact">
                            <dt>Availability</dt>
                            <dd className="rv-fact__status">
                                {i.availability.available ? <LiveDot className="rv-dot" /> : null}
                                {i.availability.label}
                            </dd>
                        </div>
                    ) : null}
                    <div className="rv-fact">
                        <dt>Current role</dt>
                        <dd>{i.currentRole}<span className="rv-fact__sub">{i.currentSince}</span></dd>
                    </div>
                    <div className="rv-fact">
                        <dt>Education</dt>
                        <dd>{i.education}<span className="rv-fact__sub">{i.graduation}</span></dd>
                    </div>
                    <div className="rv-fact rv-fact--wide">
                        <dt>Preferred roles</dt>
                        <dd>{i.roles}</dd>
                    </div>
                    <div className="rv-fact rv-fact--wide">
                        <dt>Core stack</dt>
                        <dd>{i.coreStack}</dd>
                    </div>
                </dl>
                <div ref={linksRef} className="rv-intro__links">
                    <Button href={RECRUITER_CONTACT.resumeUrl} external arrow="external">View resume</Button>
                    <TextLink href={`mailto:${RECRUITER_CONTACT.email}`} translate="no">{RECRUITER_CONTACT.email}</TextLink>
                    <TextLink href={siteStatus.links.github} external>GitHub</TextLink>
                    <TextLink href={siteStatus.links.linkedin} external>LinkedIn</TextLink>
                </div>
            </div>
            <figure ref={portraitRef} className="rv-portrait">
                <Arch>
                    <picture>
                        <source type="image/webp" srcSet={i.portrait.webp} sizes="(min-width: 1024px) 240px, 160px" />
                        <img src={i.portrait.src} alt={i.portrait.alt} width="640" height="800" decoding="async" fetchPriority="high" />
                    </picture>
                </Arch>
            </figure>
        </section>
    )
}

/* ── 04 Project entry ───────────────────────────────────── */

function ProjectEntry({ project, index }) {
    const detailsId = useId()
    // closed → open → closing → closed. `hidden` only after the close plays.
    const [state, setState] = useState('closed')
    const timer = useRef(0)
    useEffect(() => () => window.clearTimeout(timer.current), [])
    const open = state === 'open'

    const toggle = () => {
        window.clearTimeout(timer.current)
        if (state === 'open') {
            if (prefersReducedMotion()) { setState('closed'); return }
            setState('closing')
            timer.current = window.setTimeout(() => setState('closed'), RECRUITER_MOTION.close)
        } else {
            setState('open')
        }
    }

    const steps = splitPipeline(project.architecture)
    const base = project.image?.replace(/\.(png|jpe?g)$/i, '')

    return (
        <li className="rv-project">
            <div className="rv-project__head">
                <p className="rv-project__no" aria-hidden="true">{pad(index + 1)}</p>
                <div className="rv-project__main">
                    <h3 className="rv-project__title">{project.title}</h3>
                    <p className="rv-project__summary">{project.focus || project.summary}</p>
                    <dl className="rv-meta">
                        <div><dt>Role</dt><dd>{project.role}</dd></div>
                        {/solo/i.test(project.role) && /solo/i.test(project.type) ? null : <div><dt>Team</dt><dd>{project.type}</dd></div>}
                        <div><dt>Type</dt><dd>{project.categories.join(' / ')}</dd></div>
                    </dl>
                    <p className="rv-stack"><span className="sr-only">Stack: </span>{project.stack.join(' · ')}</p>
                    {project.event ? (
                        <p className="rv-outcome">
                            <span className="rv-outcome__label">Outcome</span>
                            {project.event.outcome} <span className="rv-outcome__src">{project.event.title}, {project.event.date}.</span>
                        </p>
                    ) : null}
                    <div className="rv-project__links">
                        <TextLink to={project.links.caseStudy}>Case study</TextLink>
                        {project.links.demo ? <TextLink href={project.links.demo} external>Live demo</TextLink> : null}
                        {project.links.source ? <TextLink href={project.links.source} external>Source</TextLink> : null}
                        <button
                            type="button"
                            className="rv-more"
                            aria-expanded={open}
                            aria-controls={detailsId}
                            onClick={toggle}
                        >
                            <span>{open ? 'Hide details' : 'Show details'}</span>
                            <RvIcon name="plus" size={14} className="rv-more__icon" />
                        </button>
                    </div>
                </div>
                {base ? (
                    <figure className="rv-shot">
                        <picture>
                            <source type="image/avif" srcSet={variantSrcSet(project.image, 'avif', SHOT_WIDTHS)} sizes="(min-width: 1024px) 320px, 100vw" />
                            <source type="image/webp" srcSet={variantSrcSet(project.image, 'webp', SHOT_WIDTHS)} sizes="(min-width: 1024px) 320px, 100vw" />
                            {/* No PNG/JPEG tiers (D-159): the optimised original is the fallback. */}
                            <img src={project.image} alt={`Screenshot of ${project.title}`} width="768" height="480" loading="lazy" decoding="async" />
                        </picture>
                    </figure>
                ) : null}
            </div>
            <div id={detailsId} className="rv-details" data-state={state} hidden={state === 'closed'}>
                <div className="rv-details__grid">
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
            </div>
        </li>
    )
}

ProjectEntry.propTypes = {
    project: PropTypes.object.isRequired,
    index: PropTypes.number.isRequired,
}

/* ── Page ───────────────────────────────────────────────── */

function Recruiter() {
    useSEO({ ...SEO })

    return (
        <main className="rv">
            <RecruiterBar />
            <div className="rv-layout page-wrap">
                <SectionNav />
                <div className="rv-body">
                    <Intro />

                    <Section id="rv-summary" title="Summary">
                        <div className="rv-prose">
                            {RECRUITER_SUMMARY.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
                        </div>
                    </Section>

                    <Section id="rv-experience" title="Experience and leadership">
                        {RECRUITER_EXPERIENCE_GROUPS.map((g) => (
                            <div key={g.id} className="rv-group">
                                <h3 className="rv-h3">{g.title}</h3>
                                <ol className="rv-rows">
                                    {g.entries.map((e) => (
                                        <li key={e.id} className="rv-row">
                                            <p className="rv-row__date">
                                                {e.current ? <span className="rv-now">Now</span> : null}
                                                <span>{e.dates}</span>
                                            </p>
                                            <div className="rv-row__body">
                                                <h4 className="rv-row__title">{e.title}</h4>
                                                <p className="rv-row__org">{e.org} · {e.place}</p>
                                                <p className="rv-row__text">{e.summary}</p>
                                                {e.focus.length ? <p className="rv-stack"><span className="sr-only">Tools: </span>{e.focus.join(' · ')}</p> : null}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ))}
                    </Section>

                    <Section id="rv-projects" title="Selected projects">
                        <p className="rv-intro-line">
                            The {RECRUITER_PROJECT_ENTRIES.length} strongest case studies, in order. Each opens to its problem, architecture and decisions; the full write-up is on its case-study page.
                        </p>
                        <ol className="rv-projects">
                            {RECRUITER_PROJECT_ENTRIES.map((p, idx) => <ProjectEntry key={p.slug} project={p} index={idx} />)}
                        </ol>
                        <p className="rv-more-link"><TextLink to="/projects">All projects →</TextLink></p>
                    </Section>

                    <Section id="rv-skills" title="Technical skills">
                        <p className="rv-intro-line">Grouped by area, with the projects that use each group. No self-rated levels.</p>
                        <dl className="rv-skills">
                            {RECRUITER_SKILL_GROUPS.map((g) => (
                                <div key={g.id} className="rv-skills__group">
                                    <dt>{g.title}</dt>
                                    <dd>
                                        <ul className="rv-skills__list">
                                            {g.skills.map((name) => <li key={name}>{name}</li>)}
                                        </ul>
                                        {[['Used in', g.projects], ['Written about', g.notes]].map(([label, links]) => (links.length ? (
                                            <p key={label} className="rv-skills__uses">
                                                <span className="rv-skills__label">{label}</span>
                                                {links.map((l, k) => (
                                                    <span key={l.to}>
                                                        {k ? ', ' : ''}
                                                        <Link to={l.to} className="rv-uses-link">{l.label}</Link>
                                                    </span>
                                                ))}
                                            </p>
                                        ) : null))}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </Section>

                    <Section id="rv-education" title="Education">
                        <ol className="rv-rows">
                            {RECRUITER_EDUCATION.map((e) => (
                                <li key={e.id} className="rv-row">
                                    <p className="rv-row__date">{e.dates || e.status}</p>
                                    <div className="rv-row__body">
                                        <h3 className="rv-row__title">{e.title}</h3>
                                        <p className="rv-row__org">{e.org} · {e.place}{e.dates ? ` · ${e.status}` : ''}</p>
                                        <p className="rv-row__text">{e.notes}</p>
                                        {e.link ? <p className="rv-row__links"><TextLink href={e.link.href} external>{e.link.label}</TextLink></p> : null}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Section>

                    <Section id="rv-achievements" title="Achievements and certifications">
                        <h3 className="rv-h3">Hackathons and startup events</h3>
                        <ul className="rv-ledger">
                            {RECRUITER_ACHIEVEMENT_ENTRIES.map((a) => <LedgerRow key={a.id} entry={a} />)}
                        </ul>
                        <h3 className="rv-h3">Certifications and programmes</h3>
                        <ul className="rv-ledger">
                            {RECRUITER_CERTIFICATION_ENTRIES.map((a) => <LedgerRow key={a.id} entry={a} />)}
                        </ul>
                        <p className="rv-more-link"><TextLink to="/journey">Full journey →</TextLink></p>
                    </Section>

                    <Section id="rv-notes" title="Engineering notes">
                        <ul className="rv-notes">
                            {RECRUITER_NOTES.map((n) => (
                                <li key={n.slug}>
                                    <Link to={`/blog/${n.slug}`} className="rv-note row-live">
                                        <span className="rv-note__meta">
                                            <time dateTime={n.publishedDate}>{n.date}</time>
                                            <span>{n.readTime}</span>
                                        </span>
                                        <span className="rv-note__title row-underline">{n.title}</span>
                                        <span className="rv-note__excerpt">{n.excerpt}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Section>

                    <Section id="rv-profiles" title="Profiles">
                        <ul className="rv-profiles">
                            {RECRUITER_PROFILE_ENTRIES.map((p) => (
                                <li key={p.label} className="rv-profile">
                                    <span className="rv-profile__name">{p.label}</span>
                                    <TextLink href={p.href} external className="rv-profile__link" translate="no">{p.handle}</TextLink>
                                    <span className="rv-profile__note">{p.note}</span>
                                </li>
                            ))}
                        </ul>
                    </Section>

                    <Section id="rv-contact" title="Resume and contact">
                        <div className="rv-contact">
                            <div className="rv-resume">
                                <RvIcon name="file" size={28} className="rv-resume__icon" />
                                <div>
                                    <p className="rv-resume__title">Resume</p>
                                    <p className="rv-resume__meta">{RECRUITER_CONTACT.resumeMeta}. This page holds the same facts as accessible text.</p>
                                    <div className="rv-resume__actions">
                                        <Button href={RECRUITER_CONTACT.resumeUrl} external arrow="external">Open resume</Button>
                                        <a className="rv-tool" href={RECRUITER_CONTACT.resumeUrl} download="Gaurav-Kumar-Yadav-Resume.pdf">
                                            <RvIcon name="download" /><span>Download PDF</span>
                                        </a>
                                    </div>
                                </div>
                            </div>
                            <dl className="rv-reach">
                                <div>
                                    <dt>Email</dt>
                                    <dd><TextLink href={`mailto:${RECRUITER_CONTACT.email}`} translate="no">{RECRUITER_CONTACT.email}</TextLink></dd>
                                </div>
                                <div>
                                    <dt>Hiring enquiry</dt>
                                    <dd>
                                        <TextLink href={RECRUITER_CONTACT.enquiry}>Email with the subject “Hiring enquiry”</TextLink>
                                        <span className="rv-reach__or">or use the <TextLink to="/contact">contact form</TextLink></span>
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

function LedgerRow({ entry }) {
    return (
        <li className="rv-ledger__row">
            <span className="rv-ledger__date">{entry.date}</span>
            <span className="rv-ledger__body">
                <span className="rv-ledger__title">{entry.title}</span>
                <span className="rv-ledger__org">{entry.org}{entry.note ? ` · ${entry.note}` : ''}</span>
            </span>
            <span className="rv-ledger__link">
                {entry.link ? <TextLink href={entry.link.href} external tone="muted">{entry.link.label}</TextLink> : null}
            </span>
        </li>
    )
}

LedgerRow.propTypes = { entry: PropTypes.object.isRequired }

export default Recruiter
