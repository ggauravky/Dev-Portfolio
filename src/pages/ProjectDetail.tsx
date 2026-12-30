// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One project. The header, and the screenshot of a project without a diagram,
// are also painted before JavaScript by scripts/route-shells.js: keep the two
// in step. A chapter with nothing to say is left out.

import { Suspense, useEffect, useMemo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react'
import useSEO from '../hooks/useSEO'
import { NOT_FOUND_SEO, projectSeo } from '../lib/seo'
import POSTS from 'virtual:post-index'
import { projectsData } from '../data/projectsData'
import { servicesData } from '../data/servicesData'
import { projectNotes, projectService, relatedProjects } from '../lib/related'
import { projectDiagrams } from '../data/projectDiagrams'
import { STUDY_SLUG } from '../data/portfolioStudySlug'
import { PortfolioStudy } from '../lib/routeChunks'
import {
    FIGURE_SIZES, RANKED_PROJECTS, RANK_BY_SLUG, hasRealImage, hasUrl, projectFacts, projectKicker, projectLead, splitLead,
} from '../lib/projects'
import { CHAT_ENABLED, openChat } from '../components/chat/chatEvents'
import LazyImage from '../components/LazyImage'
import Optional from '../components/Optional'
import Anchor from '../components/controls/Anchor'
import Button from '../components/controls/Button'
import TextLink from '../components/controls/TextLink'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import Reveal from '../components/layout/Reveal'
import SectionHeader from '../components/layout/SectionHeader'
import ProjectDiagram from '../components/projects/ProjectDiagram'
import type { Project as ListedProject } from '../components/projects/ProjectRow'
import './ProjectDetail.css'

type Project = ListedProject & {
    github?: string
    demo?: string
    image?: string
    screenshots?: string[]
    screensNote?: string
    isCollaborative?: boolean
    team?: { name: string; role: string; portfolio?: string }[]
    problem?: string
    solution?: string
    /** "Name: What it does" */
    features?: string[]
    /** The three projects told in full. `shot` is one of `screenshots`. */
    caseStudy?: { role: string; shot: string; caption: string; challenge: string; result: string; differently?: string }
    /** What really happens in the code, in order. Only when there is an order to tell. */
    howItWorks?: string[]
    keyDecisions?: string[]
    lessonsLearned?: string[]
    /** What it does not do, checked in the code. */
    limitations?: string[]
}

const PROJECTS: Project[] = projectsData
const RANKED: Project[] = RANKED_PROJECTS

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function Chapter({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section className="pd-chapter" aria-labelledby={id}>
            <Reveal>
                <SectionHeader id={id} label={title} />
                <div className="pd-chapter__body ds-inset">{children}</div>
            </Reveal>
        </section>
    )
}

/** "Lead - detail" items as a title and its text, when every item has both. */
function Points({ items }: { items: string[] }) {
    const parts: { lead?: string | null; rest: string }[] = items.map(splitLead)
    if (!parts.every(({ lead }) => lead)) {
        return <ul className="pd-dashes">{items.map((item) => <li key={item}>{capitalise(item)}</li>)}</ul>
    }
    return (
        <dl className="pd-points">
            {parts.map(({ lead, rest }) => (
                <div key={lead}>
                    <dt>{lead}</dt>
                    <dd>{capitalise(rest)}</dd>
                </div>
            ))}
        </dl>
    )
}

function NotFound() {
    const navigate = useNavigate()
    useEffect(() => {
        const timer = window.setTimeout(() => navigate('/projects', { replace: true }), 1500)
        return () => window.clearTimeout(timer)
    }, [navigate])
    return (
        <Page>
            <header className="ds-page-head ds-inset">
                <h1>Project not found</h1>
                <p className="ds-page-head__lead" role="status">Taking you back to all projects…</p>
            </header>
            <p className="pd-missing ds-inset"><TextLink href="/projects">All projects</TextLink></p>
        </Page>
    )
}

export default function ProjectDetail() {
    const { slug } = useParams()
    const project = PROJECTS.find((candidate) => candidate.slug === slug)
    const seo = useMemo(() => (project ? projectSeo(project) : NOT_FOUND_SEO), [project])
    useSEO(seo)
    if (!project) return <NotFound />

    const { title, accent, problem, solution, caseStudy, features = [], howItWorks = [], keyDecisions = [], lessonsLearned = [], limitations = [], techStack } = project
    const index = (RANK_BY_SLUG.get(project.slug) ?? 1) - 1
    const previous = RANKED[(index - 1 + RANKED.length) % RANKED.length]
    const next = RANKED[(index + 1) % RANKED.length]
    const related: Project[] = relatedProjects(project, RANKED)
    const service: { path: string; title: string } | undefined = projectService(project, servicesData)
    const notes = projectNotes(project.slug, POSTS.posts) as typeof POSTS.posts
    const demo = hasUrl(project.demo) ? project.demo : undefined
    const source = hasUrl(project.github) ? project.github : undefined
    const diagram = projectDiagrams[project.slug]
    const isStudy = project.slug === STUDY_SLUG
    const cover = !diagram && hasRealImage(project.image) ? project.image : undefined
    // The cover and the case study already show theirs.
    const screens = (project.screenshots ?? []).filter((src) => hasRealImage(src) && src !== cover && src !== caseStudy?.shot)
    const team = project.isCollaborative ? project.team ?? [] : []

    return (
        <Page>
            <div key={project.slug} style={accent ? { '--accent-base': accent } as CSSProperties : undefined}>
                <BackRow href="/projects" label="All projects" />
                <header className="ds-page-head pd-head ds-inset">
                    <p className="ds-page-head__count">{projectKicker(project)}</p>
                    <h1>{title}</h1>
                    <p className="ds-page-head__lead">{projectLead(project)}</p>
                    <ul className="pd-facts">{projectFacts(project).map((fact: string) => <li key={fact}>{fact}</li>)}</ul>
                    <div className="pd-actions">
                        {demo ? <Button kind="solid" href={demo} external>Live demo</Button> : null}
                        {source ? <Button href={source} external>Source on GitHub</Button> : null}
                        {CHAT_ENABLED ? (
                            <Button icon={MessageCircle} onClick={() => openChat(undefined, { context: { path: `/projects/${project.slug}`, label: title, kind: 'project' } })}>
                                Ask about this project
                            </Button>
                        ) : null}
                    </div>
                    {isStudy ? null : <ul className="pd-stack" aria-label="Stack">{techStack.map((tool) => <li key={tool}>{tool}</li>)}</ul>}
                </header>

                {diagram ? <ProjectDiagram title={title} diagram={diagram} /> : null}
                {cover ? (
                    <figure className="pd-figure">
                        <LazyImage src={cover} alt={`Screenshot of ${title}`} width={1600} height={900} priority sizes={FIGURE_SIZES} className="pd-figure__image" />
                    </figure>
                ) : null}

                {team.length ? (
                    <Chapter id="team" title="Team">
                        <ul className="pd-team">
                            {team.map(({ name, role, portfolio }) => (
                                <li key={name}>
                                    {portfolio ? <TextLink href={portfolio} external>{name}</TextLink> : <span>{name}</span>}
                                    <span>{role}</span>
                                </li>
                            ))}
                        </ul>
                    </Chapter>
                ) : null}
                {isStudy ? (
                    <Optional><Suspense fallback={<div className="pd-study-wait" />}><PortfolioStudy /></Suspense></Optional>
                ) : (
                    <>
                        {problem ? <Chapter id="problem" title="Problem"><p>{problem}</p></Chapter> : null}
                        {solution ? (
                            <Chapter id="what-i-built" title="What I built">
                                <p>{solution}</p>
                                {caseStudy ? <p>{caseStudy.role}</p> : null}
                            </Chapter>
                        ) : null}
                        {caseStudy ? (
                            <>
                                <figure className="pd-figure">
                                    <LazyImage src={caseStudy.shot} alt={`Screenshot of ${title}`} width={1600} height={1000} sizes={FIGURE_SIZES} className="pd-figure__image pd-figure__image--whole" />
                                    <figcaption>{caseStudy.caption}</figcaption>
                                </figure>
                                <Chapter id="challenge" title="The hard part"><p>{caseStudy.challenge}</p></Chapter>
                                <Chapter id="result" title="The result"><p>{caseStudy.result}</p></Chapter>
                                {caseStudy.differently ? <Chapter id="differently" title="What I’d do differently"><p>{caseStudy.differently}</p></Chapter> : null}
                            </>
                        ) : null}
                        {features.length ? <Chapter id="features" title="Main features"><Points items={features} /></Chapter> : null}
                        {howItWorks.length ? (
                            <Chapter id="how-it-works" title="How it works">
                                <ol className="pd-steps">{howItWorks.map((step) => <li key={step}>{step}</li>)}</ol>
                            </Chapter>
                        ) : null}
                        {keyDecisions.length ? <Chapter id="decisions" title="Key decisions"><Points items={keyDecisions} /></Chapter> : null}
                        {lessonsLearned.length ? <Chapter id="learned" title="What I learned"><Points items={lessonsLearned} /></Chapter> : null}
                        {limitations.length ? (
                            <Chapter id="limitations" title="Limitations">
                                <ul className="pd-dashes">{limitations.map((item) => <li key={item}>{item}</li>)}</ul>
                            </Chapter>
                        ) : null}
                    </>
                )}
                {isStudy ? (
                    <Chapter id="stack" title="Stack">
                        <ul className="pd-stack">{techStack.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                        {source ? <p className="pd-source"><TextLink href={source} external>Source on GitHub</TextLink></p> : null}
                    </Chapter>
                ) : null}
                {screens.length ? (
                    <Chapter id="screens" title="Screens">
                        {project.screensNote ? <p className="pd-screens__note">{project.screensNote}</p> : null}
                        <div className="pd-screens">
                            {screens.map((src, i) => (
                                <LazyImage key={src} src={src} alt={`${title}, screen ${i + 1} of ${screens.length}`} width={1600} height={1000} sizes={FIGURE_SIZES} className="pd-screens__image" />
                            ))}
                        </div>
                    </Chapter>
                ) : null}

                {related.length || service || notes.length ? (
                    <Chapter id="related" title="Related">
                        <ul className="pd-related">
                            {related.map((other) => <li key={other.slug}><TextLink href={`/projects/${other.slug}`}>{other.title}</TextLink><span>{other.short}</span></li>)}
                            {notes.map((note) => <li key={note.slug}><TextLink href={`/blog/${note.slug}`}>{note.title}</TextLink><span>Engineering note</span></li>)}
                            {service ? <li><TextLink href={service.path}>{service.title}</TextLink><span>Service</span></li> : null}
                        </ul>
                    </Chapter>
                ) : null}

                {isStudy ? <Optional><Suspense fallback={null}><PortfolioStudy part="details" /></Suspense></Optional> : null}

                <nav className="pd-turn" aria-label="More projects">
                    <Anchor href={`/projects/${previous.slug}`} className="ds-inset">
                        <span><ArrowLeft aria-hidden="true" />Previous</span>
                        <strong>{previous.title}</strong>
                        <small>{previous.short}</small>
                    </Anchor>
                    <Anchor href={`/projects/${next.slug}`} className="ds-inset">
                        <span>Next<ArrowRight aria-hidden="true" /></span>
                        <strong>{next.title}</strong>
                        <small>{next.short}</small>
                    </Anchor>
                </nav>
            </div>
        </Page>
    )
}
