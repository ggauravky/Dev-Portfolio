// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Projects index helpers (P4, S7). Reads src/data/projectsData.js and never edits
// it (the sitemap script regex-parses `slug:`). Presentation only: nothing here
// adds a fact; it orders, groups and splits the existing strings.

import { projectsData, projectCategories } from '../data/projectsData.js'
import { isLiveLink } from './seo.js'

/** The owner's case-study ranking (confirmed 2026-11-12, D-049; this site added third, D-241;
 * TapTrail first and Kanoon-Mate lower, D-253). */
export const CASE_STUDY_SLUGS = [
    'taptrail',
    'insightaudio',
    'dev-portfolio',
    'rag-ai-teaching-assistant',
    'kanoon-mate',
    'smart-lms',
    'smartmess',
    'real-time-chat-app',
]

const caseRank = (slug) => {
    const i = CASE_STUDY_SLUGS.indexOf(slug)
    return i === -1 ? Infinity : i
}

/**
 * The ranked index: the case studies in the owner's order, then the other
 * `featured` projects, then the rest; ties go newest first (higher id).
 */
export const RANKED_PROJECTS = [...projectsData].sort((a, b) =>
    (caseRank(a.slug) - caseRank(b.slug))
    || (Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    || (b.id - a.id),
)

export const RANK_BY_SLUG = new Map(RANKED_PROJECTS.map((p, i) => [p.slug, i + 1]))

export const isCaseStudy = (project) => CASE_STUDY_SLUGS.includes(project.slug)

export const CASE_STUDY_COUNT = RANKED_PROJECTS.filter(isCaseStudy).length

/** The heading of /projects; also painted by scripts/route-shells.js. */
export const PROJECTS_TITLE = 'Projects I have built'

/** Index lede; also painted by the static route shell (scripts/route-shells.js). */
export const PROJECTS_LEDE =
    'AI/ML and web development projects, built with Python, React, Node.js and the MERN stack. Ranked, with the case studies first.'

/**
 * One plain sentence per case study (unslop audit H-4/P-3, COPY_REVIEW ⚠): each
 * restates facts already in that project's description/solution, without the
 * "production-ready / high-performance" openers, so it can show unclamped.
 */
export const PROJECT_SUMMARIES = {
    taptrail: 'A link shortener with custom names, QR codes, passwords and expiry, and click stats that leave out bots.',
    'kanoon-mate': 'Reads legal notices, summons and FIR copies through OCR and explains them in simple words with Gemini, with the related law sections.',
    insightaudio: 'Turns YouTube links and local recordings into summaries, task lists and a transcript you can question, built in Python.',
    'rag-ai-teaching-assistant': 'Answers questions about a video course from its own lectures, citing the video and the MM:SS timestamp.',
    'smart-lms': 'A course platform where educators publish courses and lectures, with a filterable catalog and Google sign-in.',
    smartmess: 'A hostel mess app for menus, one-click attendance, meal ratings and tracked complaints, with an admin dashboard.',
    'real-time-chat-app': 'Socket.IO chat with JWT sessions in HTTP-only cookies, online status and Cloudinary image uploads.',
    'dev-portfolio': 'How this website works, from its AI chat to its payments, in three diagrams.',
}

/** One line, for lists, Home and share images. */
export const projectSummary = (project) => PROJECT_SUMMARIES[project.slug] || project.description.split(/(?<=\.)\s(?=[A-Z])/)[0]

/** The opening text of a project's own page; also painted by scripts/route-shells.js. */
export const projectLead = (project) => (project.slug === 'dev-portfolio' ? projectSummary(project) : project.description)

/** How wide a project page shows its screenshots; also used by the preload and the shell. */
export const FIGURE_SIZES = '(min-width: 768px) 734px, calc(100vw - 34px)'

/** "3 of 26, case study": where the project stands in the list. */
export const projectKicker = (project) =>
    `${RANK_BY_SLUG.get(project.slug)} of ${RANKED_PROJECTS.length}${isCaseStudy(project) ? ', case study' : ''}`

export const CATEGORIES = projectCategories

export const pad2 = (n) => String(n).padStart(2, '0')

/** `demo: '#'` means "no live demo" in the data; known-dead links (seo.js) count as none. */
export const hasUrl = isLiveLink

/** The data's placeholder image is not a screenshot: never show it. */
export const hasRealImage = (src) => Boolean(src) && !/comming-soon/.test(src)

/** Gaurav's own role, from the `team` list (team projects only). */
const ownRole = (project) =>
    project.team?.find((member) => /Gaurav Kumar Yadav/i.test(member.name))?.role || null

/** The line of facts under a project's summary; also painted by scripts/route-shells.js. */
export const projectFacts = (project) => [
    project.language,
    project.year && String(project.year),
    project.categories.join(' / '),
    project.isCollaborative ? 'Team' : 'Solo',
    ownRole(project),
].filter(Boolean)

/** Smallest generated variant of a project image (scripts/generate-image-variants.js). */
export const previewSrc = (src) => src.replace(/\.(png|jpe?g)$/i, '-480.webp')

/**
 * A project's preview (S7 hover preview, Home's tap preview; D-153): the
 * 480px screenshot and one line of context (what it is, how it was built,
 * whether it is live). Null when the project has no real screenshot, so no
 * request is ever made for a placeholder.
 */
export function projectPreview(project) {
    if (!hasRealImage(project.image)) return null
    const meta = [
        project.categories.join(' / '),
        project.techStack.slice(0, 2).join(', '),
        hasUrl(project.demo) ? 'Live' : null,
    ].filter(Boolean).join(' · ')
    return { key: project.slug, src: previewSrc(project.image), caption: { title: project.title, meta } }
}

/**
 * "Lead: rest" or "Lead - rest" → { lead, rest } for decision lists. A colon only
 * splits when the rest starts with a capital ("timestamps: true …" stays whole).
 */
export function splitLead(item) {
    const dash = item.match(/^(.{3,64}?)\s+-\s+(.+)$/)
    if (dash) return { lead: dash[1], rest: dash[2] }
    const colon = item.match(/^(.{3,64}?):\s+([A-Z].+)$/)
    if (colon) return { lead: colon[1], rest: colon[2] }
    return { lead: '', rest: item }
}
