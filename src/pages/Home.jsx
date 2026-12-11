// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Home (P3, direction A — Monograph). Each section is a different "page" of the
// book: title page, essay, contents, list, notebook, timeline, colophon.
// Motion moments: (1) S6 hero-name weight axis, (2) section reveals with
// line-masked headings. Nothing else moves on its own; the hero live panel
// (HeroLive, D-074) only changes text once a minute.

import { useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { getFeaturedBlogs } from '../data/blogsData'
import { projectsData } from '../data/projectsData'
import { RANKED_PROJECTS, projectPreview, projectSummary, titleParts } from '../lib/projects'
import { useFinePointer, useReducedMotion } from '../lib/motion'
import { shortDateLabel } from '../lib/dates'
import { journeyData } from '../data/journeyData'
import { siteStatus } from '../data/siteStatus'
import Reveal from '../components/Reveal'
import LineMask from '../components/LineMask'
import HeroName from '../components/home/HeroName'
import HeroLive from '../components/home/HeroLive'
import SupportLink from '../components/support/SupportLink'
import NeuralField from '../components/home/NeuralField'
import WorkPeek from '../components/home/WorkPeek'
import FigmaSelect, { Sel } from '../components/home/FigmaSelect'
import RvIcon from '../components/recruiter/RvIcon'
import HoverPreview from '../components/ui/HoverPreview'
import { usePointerParallax } from '../hooks/usePointerParallax'
import { Button, RowArrow, TextLink } from '../components/ui'
import './Home.css'

const SEO = staticSeo('/')

const NAME = 'Gaurav Kumar Yadav'
const SELECTED_WORK_LIMIT = 6

// Module-level: the data is static, so compute once.
// The owner's ranked case studies (src/lib/projects.js, D-049), same as /projects.
const SELECTED_WORK = RANKED_PROJECTS.slice(0, SELECTED_WORK_LIMIT)
const NOTEBOOK = getFeaturedBlogs()
const JOURNEY_BY_DATE = [...journeyData].sort((a, b) => new Date(b.date) - new Date(a.date))
const LATEST_JOURNEY = JOURNEY_BY_DATE.slice(0, 3)
const CURRENT_ROLES = JOURNEY_BY_DATE.filter((item) => /present/i.test(item.dateLabel))

// The Notebook section is optional, so the sections after it shift up by one.
const HAS_NOTEBOOK = NOTEBOOK.length > 0
const JOURNEY_INDEX = HAS_NOTEBOOK ? 5 : 4
const CONTACT_INDEX = JOURNEY_INDEX + 1

const SKILLS = [
    { group: 'AI & ML', items: ['Python', 'Machine Learning', 'Data Analysis', 'Pandas', 'NumPy'] },
    { group: 'Web', items: ['React', 'JavaScript', 'Tailwind CSS', 'Node.js', 'Git'] },
    { group: 'Languages', items: ['Python', 'JavaScript', 'C', 'SQL'] },
]

function pad(n) {
    return String(n).padStart(2, '0')
}

/** Section shell: number + name in the margin rail, line-masked heading. */
function Section({ id, index, title, children, footer }) {
    const headingId = `${id}-title`
    return (
        <section id={id} className="home-section" aria-labelledby={headingId}>
            <Reveal className="page-wrap page-grid">
                <p className="page-rail" aria-hidden="true">{pad(index)}</p>
                <div className="page-main">
                    <h2 id={headingId} className="home-h2">
                        <LineMask text={title} />
                    </h2>
                    {children}
                    {footer ? <div className="home-more">{footer}</div> : null}
                </div>
            </Reveal>
        </section>
    )
}

Section.propTypes = {
    id: PropTypes.string.isRequired,
    index: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    children: PropTypes.node,
    footer: PropTypes.node,
}

function Home() {
    const heroRef = useRef(null)
    const metaRef = useRef(null)
    // Depth, not light (D-148): the meta rail drifts a few px against the pointer.
    usePointerParallax(metaRef, heroRef, { max: 4 })

    // Selected work previews (S7, D-153): the screenshot and its context line
    // follow the pointer on a fine pointer, sit beside a keyboard-focused row,
    // and become a tap-to-open preview on touch screens (WorkPeek).
    const finePointer = useFinePointer()
    const reducedMotion = useReducedMotion()
    const showPreview = finePointer && !reducedMotion
    const previewRef = useRef(null)
    const onWorkEnter = useCallback((event, project) => {
        if (event.pointerType !== 'mouse') return
        const content = projectPreview(project)
        if (content) previewRef.current?.show(content, event.clientX, event.clientY)
        else previewRef.current?.hide()
    }, [])
    const onWorkFocus = useCallback((event, project) => {
        if (!event.currentTarget.matches(':focus-visible')) return
        const content = projectPreview(project)
        const title = event.currentTarget.querySelector('.work-row__title')
        if (content && title) previewRef.current?.showBeside(content, title)
        else previewRef.current?.hide()
    }, [])
    const hidePreview = useCallback(() => previewRef.current?.hide(), [])
    const onWorkMove = useCallback((event) => {
        if (event.pointerType === 'mouse') previewRef.current?.move(event.clientX, event.clientY)
    }, [])
    useSEO({
        ...SEO,
    })

    return (
        <main className="home">
            {/* Title page */}
            <section ref={heroRef} className="home-hero" aria-labelledby="home-title">
                <div className="page-wrap page-grid">
                    <p ref={metaRef} className="page-rail home-hero__meta">
                        <span>Lucknow, India</span>
                        <span>BCA, BBD University</span>
                        {/* Recruiter view entry (D-158), wide screens only; the
                            static shell in index.html paints the same markup. */}
                        <Link to="/recruiter" className="hero-recruiter">
                            <span className="hero-recruiter__top">
                                <RvIcon name="briefcase" size={16} className="hero-recruiter__icon" />
                                <RvIcon name="arrow" size={14} className="hero-recruiter__arrow" />
                            </span>
                            <span className="hero-recruiter__title">Recruiter view</span>
                            <span className="hero-recruiter__desc">A focused professional overview.</span>
                        </Link>
                    </p>

                    <div className="home-hero__main">
                        <HeroName id="home-title" name={NAME} />
                        <p className="home-hero__lede">
                            Gaurav Kumar Yadav is an AI/ML and full stack developer. I build machine learning projects and web products with Python, React and Node.js.
                        </p>
                        <HeroLive />
                        <SupportLink className="hero-support" note="Help me keep building and sharing." />
                        <NeuralField heroRef={heroRef} />
                        <div className="home-hero__actions">
                            <Button to="/projects" arrow trace>View projects</Button>
                            <Button to="/services" variant="secondary">Book a service</Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Essay */}
            <Section
                id="about"
                index={1}
                title="About"
                footer={<TextLink magnetic to="/about">More about me →</TextLink>}
            >
                <FigmaSelect>
                <div className="home-prose">
                    <p>
                        I&apos;m a <Sel>BCA student</Sel> at <Sel>BBD University</Sel> (BBDU), Lucknow, working towards <Sel>AI/ML</Sel> and <Sel>web development</Sel> by solving real problems with practical, user-first software.
                    </p>
                    <p>
                        I build beginner <Sel>machine learning</Sel> projects, <Sel>data science</Sel> foundations and production web interfaces with <Sel>React</Sel>, <Sel>Node.js</Sel> and the <Sel>MERN stack</Sel>, with <Sel>Python</Sel> on the ML side.
                    </p>
                </div>
                <dl className="home-facts">
                    {CURRENT_ROLES.length ? (
                        <>
                            <dt>Now</dt>
                            <dd>
                                <ul>
                                    {CURRENT_ROLES.map((role) => (
                                        <li key={role.id} className="home-now">
                                            <span className="home-now__dot" aria-hidden="true" />
                                            <span>{role.title}, <Sel wrap>{role.organization}</Sel></span>
                                        </li>
                                    ))}
                                </ul>
                            </dd>
                        </>
                    ) : null}
                    <dt>Profiles</dt>
                    <dd className="home-facts__links">
                        <TextLink href={siteStatus.links.github} external data-sel="">GitHub</TextLink>
                        <TextLink href={siteStatus.links.leetcode} external data-sel="">LeetCode</TextLink>
                        <TextLink href={siteStatus.links.linkedin} external data-sel="">LinkedIn</TextLink>
                    </dd>
                </dl>
                </FigmaSelect>
            </Section>

            {/* Contents */}
            <Section
                id="work"
                index={2}
                title="Selected work"
                footer={<TextLink magnetic to="/projects">All {projectsData.length} projects →</TextLink>}
            >
                <ol className="work-index" {...(showPreview ? { onPointerMove: onWorkMove, onPointerLeave: hidePreview } : {})}>
                    {SELECTED_WORK.map((project, i) => (
                        <li key={project.id}>
                            <Link
                                to={`/projects/${project.slug}`}
                                className="work-row row-live"
                                data-cursor="View"
                                {...(showPreview ? {
                                    onPointerEnter: (event) => onWorkEnter(event, project),
                                    onFocus: (event) => onWorkFocus(event, project),
                                    onBlur: hidePreview,
                                } : {})}
                            >
                                <span className="work-row__no" aria-hidden="true">{pad(i + 1)}</span>
                                <span className="work-row__body">
                                    <span className="work-row__title row-underline">{titleParts(project.title).map((part, k) => (part.keep ? <span key={k} className="nowrap">{part.text}</span> : part.text))}</span>
                                    <span className="work-row__desc">{projectSummary(project)}</span>
                                </span>
                                <span className="work-row__meta">
                                    <span>{project.categories.join(' / ')}</span>
                                    <span>{project.isCollaborative ? 'Team' : 'Solo'}</span>
                                    <span className="work-row__stack">{project.techStack.slice(0, 3).join(', ')}</span>
                                </span>
                                <RowArrow className="work-row__arrow" />
                            </Link>
                            {finePointer ? null : <WorkPeek project={project} />}
                        </li>
                    ))}
                </ol>
            </Section>

            {/* List */}
            <Section
                id="skills"
                index={3}
                title="Skills"
                footer={<TextLink magnetic to="/skills">All skills →</TextLink>}
            >
                <dl className="skills-list">
                    {SKILLS.map(({ group, items }) => (
                        <div key={group} className="skills-list__row">
                            <dt>{group}</dt>
                            <dd>{items.join(', ')}</dd>
                        </div>
                    ))}
                </dl>
            </Section>

            {/* Notebook */}
            {HAS_NOTEBOOK ? (
                <Section
                    id="notebook"
                    index={4}
                    title="Notebook"
                    footer={<TextLink magnetic to="/blog">All engineering notes →</TextLink>}
                >
                    <ul className="note-list">
                        {NOTEBOOK.map((post) => (
                            <li key={post.id}>
                                <Link to={`/blog/${post.slug}`} className="note-row row-live" data-cursor="Open">
                                    <span className="note-row__meta">
                                        <span>{post.category}</span>
                                        <span>{post.status === 'preview' ? 'Preview' : post.readTime}</span>
                                    </span>
                                    <span className="note-row__title row-underline">{post.title}</span>
                                    <span className="note-row__excerpt">{post.excerpt}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Section>
            ) : null}

            {/* Timeline */}
            <Section
                id="journey"
                index={JOURNEY_INDEX}
                title="Journey"
                footer={<TextLink magnetic to="/journey">Full journey →</TextLink>}
            >
                <p className="home-intro">
                    Internships, workshops, hackathons, community events and certifications, newest first.
                </p>
                <ol className="journey-list">
                    {LATEST_JOURNEY.map((item) => (
                        <li key={item.id} className="journey-row">
                            <span className="journey-row__date">{shortDateLabel(item.dateLabel)}</span>
                            <span className="journey-row__title">{item.title}</span>
                            <span className="journey-row__org">{item.organization} · {item.category}</span>
                        </li>
                    ))}
                </ol>
            </Section>

            {/* Contact */}
            <Section id="contact" index={CONTACT_INDEX} title="Contact">
                <p className="home-contact__lede">
                    Based in Lucknow, Uttar Pradesh, India. Internships, freelance projects and collaborations, by email or WhatsApp.
                </p>
                <div className="home-contact__actions">
                    <Button to="/contact" arrow>Get in touch</Button>
                    <TextLink href={`mailto:${siteStatus.email}`} className="home-contact__email" translate="no">{siteStatus.email}</TextLink>
                </div>
            </Section>
            {showPreview ? <HoverPreview ref={previewRef} crossfade /> : null}
        </main>
    )
}

export default Home
