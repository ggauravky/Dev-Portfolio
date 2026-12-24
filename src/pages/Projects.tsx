// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Every project. The filter, order and search live in the URL, so a link, a
// reload and the back button keep them. The header is also painted before
// JavaScript by scripts/route-shells.js: keep the two in step.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FocusEvent, PointerEvent } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { projectsData } from '../data/projectsData'
import { emailHref } from '../data/siteStatus'
import {
    CASE_STUDY_COUNT, CATEGORIES, PROJECTS_LEDE, PROJECTS_TITLE, RANKED_PROJECTS, RANK_BY_SLUG, isCaseStudy, projectPreview, projectSummary,
} from '../lib/projects'
import { findSkill, projectsUsing } from '../lib/skillUsage'
import { useListMotion } from '../lib/listMotion'
import { useFinePointer, useReducedMotion } from '../lib/motion'
import { preloadCaseStudy } from '../lib/viewTransition'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import SectionHeader from '../components/layout/SectionHeader'
import Button from '../components/controls/Button'
import FilterBar from '../components/controls/FilterBar'
import SearchField from '../components/controls/SearchField'
import TextLink from '../components/controls/TextLink'
import AskProject from '../components/projects/AskProject'
import ProjectRow from '../components/projects/ProjectRow'
import type { Project } from '../components/projects/ProjectRow'
import HoverPreview from '../components/projects/HoverPreview'
import './Projects.css'

type Preview = { show: (content: unknown, x: number, y: number) => void; showBeside: (content: unknown, el: Element) => void; move: (x: number, y: number) => void; hide: () => void }

const SEO = staticSeo('/projects')
const SEO_LIST = {
    '@type': 'ItemList',
    name: 'Gaurav Kumar Yadav Project Portfolio',
    itemListElement: projectsData.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `https://ggauravky.vercel.app/projects/${project.slug}`,
        name: project.title,
    })),
}

const PROJECTS: (Project & { featured?: boolean })[] = RANKED_PROJECTS
const SORTS = [{ id: 'rank', label: 'Rank' }, { id: 'title', label: 'Title' }, { id: 'stack', label: 'Stack size' }]
const FILTERS = CATEGORIES.map((id: string) => ({
    id, label: id, count: id === 'All' ? PROJECTS.length : PROJECTS.filter((p) => p.categories.includes(id)).length,
}))
const CASE_STUDIES = PROJECTS.filter(isCaseStudy)
const OTHERS = PROJECTS.filter((p) => !isCaseStudy(p))
const isSmall = (project: { featured?: boolean; slug: string }) => !project.featured && !isCaseStudy(project)
const SMALL_COUNT = PROJECTS.filter(isSmall).length

const rank = (project: Project) => RANK_BY_SLUG.get(project.slug) ?? 0
const matches = (project: Project, q: string) => !q
    || [project.title, project.short ?? '', project.description, ...project.techStack].some((text) => text.toLowerCase().includes(q))

function sorted(list: typeof PROJECTS, sort: string) {
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'stack') return [...list].sort((a, b) => b.techStack.length - a.techStack.length || rank(a) - rank(b))
    return list
}

export default function Projects() {
    useSEO({ ...SEO, additionalJsonLd: SEO_LIST })

    const [params, setParams] = useSearchParams()
    const { hash } = useLocation()
    const askedFor = PROJECTS.find((project) => `#${project.slug}` === hash)
    const [expanded, setExpanded] = useState(false)
    const showAll = expanded || Boolean(askedFor && isSmall(askedFor))

    const category = CATEGORIES.includes(params.get('category') ?? '') ? params.get('category')! : 'All'
    const sort = SORTS.find(({ id }) => id === params.get('sort'))?.id ?? 'rank'
    const query = params.get('q') ?? ''
    const q = query.trim().toLowerCase()
    // From a skill on Home: only the projects that use it.
    const skill = findSkill(params.get('skill'))
    const filtered = category !== 'All' || q !== '' || skill !== null
    const grouped = !filtered && sort === 'rank'

    // A filter is a step the back button undoes; typing is not.
    const setParam = (key: string, value: string, fallback: string, replace = false) => {
        setParams((prev) => {
            const next = new URLSearchParams(prev)
            if (!value || value === fallback) next.delete(key)
            else next.set(key, value)
            return next
        }, { replace, preventScrollReset: true })
    }
    const clear = () => setParams({}, { preventScrollReset: true })

    const found = useMemo(
        () => sorted((skill ? projectsUsing(skill) as typeof PROJECTS : PROJECTS).filter((p) => (category === 'All' || p.categories.includes(category)) && matches(p, q)), sort),
        [category, q, sort, skill],
    )

    const list = useRef<HTMLDivElement>(null)
    useListMotion(list, `${category}|${sort}|${q}|${skill}|${showAll}`)

    const preview = useRef<Preview>(null)
    const withPreview = useFinePointer() && !useReducedMotion()
    // A row can leave from under a still pointer.
    useEffect(() => { preview.current?.hide() }, [found, showAll])
    const hidePreview = useCallback(() => preview.current?.hide(), [])

    const row = (project: (typeof PROJECTS)[number]) => {
        const onEnter = (event: PointerEvent) => {
            preloadCaseStudy()
            if (event.pointerType !== 'mouse') return
            const content = projectPreview(project)
            if (content) preview.current?.show(content, event.clientX, event.clientY)
            else hidePreview()
        }
        const onFocus = (event: FocusEvent) => {
            preloadCaseStudy()
            const title = event.target.matches('a:focus-visible') ? event.target.querySelector('.pr-row__title') : null
            const content = title ? projectPreview(project) : null
            if (title && content) preview.current?.showBeside(content, title)
            else hidePreview()
        }
        return (
            <li key={project.slug} id={project.slug} data-row={project.slug} hidden={grouped && !showAll && isSmall(project)} onPointerEnter={onEnter} onFocus={onFocus} onBlur={hidePreview}>
                <ProjectRow project={project} summary={projectSummary(project)} full />
                <AskProject slug={project.slug} title={project.title} />
            </li>
        )
    }

    const onMove = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        if ((event.target as Element).closest('.pr-ask')) hidePreview()
        else preview.current?.move(event.clientX, event.clientY)
    }

    const where = `${skill ? ` that use ${skill}` : ''}${category === 'All' ? '' : ` in ${category}`}`
    return (
        <Page>
            <BackRow href="/" label="Home" />
            <header className="ds-page-head ds-inset">
                <p className="ds-page-head__count">{PROJECTS.length} projects, {CASE_STUDY_COUNT} case studies</p>
                <h1>{PROJECTS_TITLE}</h1>
                <p className="ds-page-head__lead">{PROJECTS_LEDE}</p>
            </header>

            <form className="pl-controls ds-inset" role="search" aria-label="Filter projects" onSubmit={(event) => event.preventDefault()}>
                <SearchField label="Search projects by name, stack or description" hint="Name, stack or description" value={query} onChange={(value) => setParam('q', value, '', true)} />
                <FilterBar label="Show" options={FILTERS} value={category} onChange={(id) => setParam('category', id, 'All')} />
                <div className="pl-order">
                    <span aria-hidden="true">Order</span>
                    <FilterBar label="Order" options={SORTS} value={sort} onChange={(id) => setParam('sort', id, 'rank')} />
                </div>
            </form>

            <p className={filtered ? 'pl-status ds-inset' : 'sr-only'} role="status">
                {filtered ? `${found.length} of ${PROJECTS.length} projects${where}` : `${PROJECTS.length} projects`}
            </p>

            {skill ? <p className="pl-skill ds-inset"><TextLink href="/projects">Show all projects</TextLink></p> : null}

            <div className="pl-list" ref={list} onPointerMove={withPreview ? onMove : undefined} onPointerLeave={hidePreview}>
                {grouped ? (
                    <>
                        <section aria-labelledby="case-studies">
                            <SectionHeader id="case-studies" label="Case studies" />
                            <ul>{CASE_STUDIES.map(row)}</ul>
                        </section>
                        <section aria-labelledby="more-projects">
                            <SectionHeader id="more-projects" label="More projects" />
                            <ul>{OTHERS.map(row)}</ul>
                        </section>
                    </>
                ) : <ul className="pl-found">{found.map(row)}</ul>}
            </div>

            {grouped && !showAll ? (
                <div className="pl-more ds-inset">
                    <Button onClick={() => setExpanded(true)}>Show {SMALL_COUNT} smaller projects</Button>
                </div>
            ) : null}

            {found.length === 0 ? (
                <div className="pl-empty ds-inset">
                    <p>{q ? <>Nothing matches “{query.trim()}”{where}.</> : <>No projects{where} yet.</>}</p>
                    <p>Try a technology, such as React or Python, or show every project.</p>
                    <Button onClick={clear}>Clear filters</Button>
                </div>
            ) : null}

            <p className="pl-close ds-inset">
                <TextLink href="/services">Book a service</TextLink>
                <TextLink href={emailHref()}>Email me</TextLink>
            </p>

            {withPreview ? <HoverPreview ref={preview} crossfade /> : null}
        </Page>
    )
}
