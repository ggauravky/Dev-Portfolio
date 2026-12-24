// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// What the share image of each public page says (D-234). Text comes from the
// same data as the page. Home and the private pages use the portrait cover.
import { projectsData } from '../../src/data/projectsData.js'
import { servicesData } from '../../src/data/servicesData.js'
import { getPublishedBlogs } from '../../src/data/blogsData.js'
import { PROJECTS_LEDE, PROJECTS_TITLE, projectSummary } from '../../src/lib/projects.js'
import { STATIC_HEADS, journeyHead, servicesHead, updatesHead } from '../../src/lib/pageHeads.js'
import { journeyData } from '../../src/data/journeyData.js'
import { updates } from '../../src/data/updatesData.js'
import { PRICE_RULE } from '../../src/data/servicesData.js'
import { absoluteUrl, hasCover, coverPath } from '../../src/lib/seo.js'

const firstSentence = (text) => text.split(/(?<=\.)\s(?=[A-Z])/)[0]
const page = (path, { title, lede }, name = title) => ({ path, kind: '', title: name, line: firstSentence(lede) })

export const covers = () => [
    page('/about', { ...STATIC_HEADS['/about'], lede: 'Full-stack developer and final-year BCA student, building web products and practical AI tools.' }, 'About Gaurav Kumar Yadav'),
    page('/projects', { title: PROJECTS_TITLE, lede: PROJECTS_LEDE }),
    page('/journey', journeyHead(journeyData)),
    page('/services', servicesHead(servicesData, PRICE_RULE)),
    page('/blog', STATIC_HEADS['/blog']),
    page('/updates', updatesHead(updates)),
    page('/privacy', STATIC_HEADS['/privacy']),
    page('/terms', STATIC_HEADS['/terms']),
    page('/refund', STATIC_HEADS['/refund']),
    ...servicesData.map((service) => ({ path: service.path, kind: 'Service', title: service.title, line: service.summary })),
    ...getPublishedBlogs().map((post) => ({ path: `/blog/${post.slug}`, kind: 'Engineering note', title: post.title, line: '' })),
    ...projectsData.map((project) => ({ path: `/projects/${project.slug}`, kind: 'Project', title: project.title, line: firstSentence(projectSummary(project)), accent: project.accent })),
].map((cover) => {
    if (!hasCover(cover.path)) throw new Error(`og: ${cover.path} has a cover but seo.js gives it none`)
    return { ...cover, file: coverPath(cover.path), url: absoluteUrl(cover.path).replace('https://', '') }
})
