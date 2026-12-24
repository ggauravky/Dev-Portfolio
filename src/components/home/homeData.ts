// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The few facts Home shows, picked from the full data files. Runs only at build
// time (scripts/home-data.js): Home imports the result as `virtual:home-data`,
// so a visitor does not download every project, post and journey entry.
import { projectsData } from '../../data/projectsData'
import { getPublishedBlogs } from '../../data/blogsData'
import { journeyData } from '../../data/journeyData'
import { servicesData } from '../../data/servicesData'
import { homeSkillGroups } from '../../lib/skillUsage'
import { projectSummary } from '../../lib/projects'
import type { Project } from '../projects/ProjectRow'

/** Chosen by the owner, in this order (docs/redesign/04-home-sections.md). */
const SELECTED = ['insightaudio', 'rag-ai-teaching-assistant', 'real-time-chat-app', 'instax']
const LATEST_ROLE = 'ashoksoft-fullstack-intern-2026'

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
        latestEmployer: journeyData.find((entry) => entry.id === LATEST_ROLE)?.organization ?? null,
        /** Title of the example project of each service, by project slug. */
        exampleTitles: Object.fromEntries(servicesData.flatMap(({ exampleSlug }) => {
            const project = projects.find(({ slug }) => slug === exampleSlug)
            return project ? [[project.slug, project.title]] : []
        })) as Record<string, string>,
        skillGroups: homeSkillGroups(),
    }
}
