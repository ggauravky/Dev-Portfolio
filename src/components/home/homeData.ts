// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The few facts Home shows, picked from the full data files. Runs only at build
// time (scripts/home-data.js): Home imports the result as `virtual:home-data`,
// so a visitor does not download every project, post and journey entry.
import { projectsData } from '../../data/projectsData'
import { categories, getPublicBlogs, getPublishedBlogs } from '../../data/blogsData'
import { journeyData } from '../../data/journeyData'
import { servicesData } from '../../data/servicesData'
import { homeSkillGroups, projectsUsing } from '../../lib/skillUsage'
import { previewSrc, projectSummary } from '../../lib/projects'
import { hasRealImage } from '../../lib/seo'
import type { Project } from '../projects/ProjectRow'

/** Chosen by the owner, in this order (docs/redesign/04-home-sections.md). */
const SELECTED = ['insightaudio', 'rag-ai-teaching-assistant', 'real-time-chat-app', 'instax']
const LATEST_ROLE = 'ashoksoft-fullstack-intern-2026'

const latestRole = () => {
    const entry = journeyData.find(({ id }) => id === LATEST_ROLE)
    return entry ? { id: entry.id, employer: entry.organization } : null
}

const pickProject = (project: Project): Project => ({
    slug: project.slug,
    title: project.title,
    short: project.short,
    year: project.year,
    language: project.language,
    accent: project.accent,
    description: projectSummary(project),
    techStack: project.techStack,
    categories: project.categories,
})

export function homeData() {
    const projects = projectsData as unknown as Project[]
    return {
        projectCount: projects.length,
        selected: SELECTED.flatMap((slug) => projects.filter((project) => project.slug === slug)).map(pickProject),
        posts: [...getPublishedBlogs()]
            .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
            .slice(0, 3)
            .map(({ slug, title, publishedDate }) => ({ slug, title, publishedDate })),
        journey: [...journeyData]
            .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
            .slice(0, 3)
            .map(({ id, title, dateLabel, organization, category }) => ({ id, title, dateLabel, organization, category })),
        latestRole: latestRole(),
        /** Title of the example project of each service, by project slug. */
        exampleTitles: Object.fromEntries(servicesData.flatMap(({ exampleSlug }) => {
            const project = projects.find(({ slug }) => slug === exampleSlug)
            return project ? [[project.slug, project.title]] : []
        })) as Record<string, string>,
        skillGroups: homeSkillGroups(),
    }
}

export type SkillProject = { title: string; line: string; image: string | null }
const CARD_PROJECTS = 3
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** The best projects of each skill, for the preview card (`virtual:skill-projects`), loaded only when one opens. */
export function skillProjects() {
    const projects: Record<string, SkillProject> = {}
    const skills: Record<string, string[]> = {}
    for (const { name } of homeSkillGroups().flatMap((group) => group.skills)) {
        const top = (projectsUsing(name) as unknown as (Project & { image?: string })[]).slice(0, CARD_PROJECTS)
        if (top.length === 0) continue
        skills[name] = top.map(({ slug }) => slug)
        for (const { slug, title, short, image } of top) {
            projects[slug] = { title, line: sentence(short ?? ''), image: hasRealImage(image) ? previewSrc(image as string) : null }
        }
    }
    return { projects, skills }
}

type PostFacts = { id: string; slug: string; title: string; excerpt: string; category: string; status: string; tags: string[]; date: string; publishedDate: string; readTime: string }

/** What a list of notes shows, without the notes' text (Blog, Journey). */
export const postIndex = () => ({
    categories: categories as string[],
    posts: (getPublicBlogs() as unknown as PostFacts[]).map(({ id, slug, title, excerpt, category, status, tags, date, publishedDate, readTime }) => (
        { id, slug, title, excerpt, category, status, tags, date, publishedDate, readTime })),
})
