// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Recruiter view data (D-158). Reads the existing data files through the
// selection in src/data/recruiterData.js; computes nothing that is not already
// in the repo. Used by src/pages/Recruiter.jsx and, for the header and
// introduction, by the static route shell (scripts/route-shells.js), so the two
// paint the same text.

import { projectsData } from '../data/projectsData.js'
import { journeyData } from '../data/journeyData.js'
import { NOW } from '../data/aboutData.js'
import { siteStatus } from '../data/siteStatus.js'
import { getPublishedBlogArchive } from '../data/blogsData.js'
import {
    PROJECT_EVENTS,
    PROJECT_FOCUS,
    RECRUITER_ACHIEVEMENTS,
    RECRUITER_CERTIFICATIONS,
    RECRUITER_EXPERIENCE,
    RECRUITER_PROFILES,
    RECRUITER_PROJECTS,
    RECRUITER_SKILLS,
    SHORT_TITLES,
} from '../data/recruiterData.js'
import { RANKED_PROJECTS, hasRealImage, hasUrl, ownRole, projectSummary, projectType } from './projects.js'

const bySlug = new Map(projectsData.map((p) => [p.slug, p]))
const byJourneyId = new Map(journeyData.map((e) => [e.id, e]))

const pick = (ids, map) => ids.map((id) => {
    const entry = map.get(id)
    // A wrong id in the config is a build-time mistake, not something to hide.
    if (!entry) throw new Error(`recruiter: unknown id "${id}"`)
    return entry
})

const bca = byJourneyId.get('bbdu-bca-2024')
const latest = byJourneyId.get('ashoksoft-fullstack-intern-2026')

/** Introduction facts; every value is quoted from the data files. */
export const RECRUITER_INTRO = {
    name: 'Gaurav Kumar Yadav',
    // The home page title (src/lib/seo.js STATIC['/']): "AI/ML & Full Stack Developer".
    designation: 'Full-stack and AI/ML developer',
    location: 'Lucknow, Uttar Pradesh, India',
    availability: siteStatus.availability,
    // Completed (journeyData: August – November 2026); kept as the latest role.
    latestRole: `${latest.title}, ${latest.organization}`,
    latestPeriod: 'August – November 2026, completed',
    education: `BCA, ${bca.organization}`,
    // Journey says March 2027, the resume September 2027; the year is common to both.
    graduation: 'Expected graduation 2027',
    // The Contact page and siteStatus: internships, entry-level roles, freelance.
    roles: 'Full-stack and AI/ML engineering: internships and entry-level roles',
    // The first names of the skills groups below that every selected project draws on.
    coreStack: 'React, Next.js, Node.js, PostgreSQL, MongoDB, Python',
    portrait: {
        src: '/images/recruiter/portrait-640.jpg',
        webp: '/images/recruiter/portrait-320.webp 320w, /images/recruiter/portrait-640.webp 640w',
        alt: 'Portrait of Gaurav Kumar Yadav',
    },
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** Summary, from the About page facts, the journey and the project data. */
export const RECRUITER_SUMMARY = [
    'Full-stack and AI/ML developer in the final year of a BCA at Babu Banarasi Das University, Lucknow, and he recently completed a full-stack developer internship at Ashoksoft Technologies. He builds complete web products: React and Next.js interfaces, Node.js and Express APIs, and data models in PostgreSQL with Prisma and in MongoDB.',
    'On the AI side he works in Python on retrieval-augmented generation, speech-to-text, OCR and machine-learning workflows, alongside a minor in AI and Data Science with IIT Mandi and Masai. Most of the projects below put a model to work inside a complete application, from the data layer and APIs to deployment.',
    `Beyond the code, he is the Uttar Pradesh State Lead for Open Source Connect India and has taken part in ${WORDS[RECRUITER_ACHIEVEMENTS.length] || RECRUITER_ACHIEVEMENTS.length} hackathons and startup events.`,
]

/** Experience and leadership: dates, place and stack from journeyData, the plainer wording from recruiterData. */
const experienceEntry = (cfg) => {
    const [e] = pick([cfg.id], byJourneyId)
    return {
        id: e.id,
        group: cfg.group,
        title: cfg.title || e.title,
        org: e.organization,
        dates: e.dateLabel.replace(' - ', ' to '),
        place: [...new Set([e.location, e.mode].filter(Boolean))].join(' · '),
        current: /present/i.test(e.dateLabel),
        summary: cfg.summary || e.description,
        focus: (e.technologies || []).slice(0, 6),
        link: e.certificateUrl ? { href: e.certificateUrl, label: 'Certificate' } : null,
    }
}
const EXPERIENCE = RECRUITER_EXPERIENCE.map(experienceEntry)
export const RECRUITER_EXPERIENCE_GROUPS = [
    { id: 'work', title: 'Work experience and internships', entries: EXPERIENCE.filter((e) => e.group === 'work') },
    { id: 'leadership', title: 'Leadership and open source', entries: EXPERIENCE.filter((e) => e.group === 'leadership') },
]

/** Selected projects with everything their entry shows. */
export const RECRUITER_PROJECT_ENTRIES = pick(RECRUITER_PROJECTS, bySlug).map((p) => {
    const event = PROJECT_EVENTS[p.slug] ? byJourneyId.get(PROJECT_EVENTS[p.slug]) : null
    return {
        slug: p.slug,
        title: p.title,
        summary: projectSummary(p),
        focus: PROJECT_FOCUS[p.slug] || null,
        type: projectType(p),
        role: ownRole(p) || 'Solo build',
        categories: p.categories,
        stack: p.techStack,
        image: hasRealImage(p.image) ? p.image : null,
        problem: p.problem,
        solution: p.solution,
        architecture: p.architecture,
        decisions: (p.keyDecisions || []).slice(0, 4),
        lessons: (p.lessonsLearned || []).slice(0, 2),
        event: event ? { title: event.title, date: event.dateLabel, outcome: event.outcomes } : null,
        links: {
            caseStudy: `/projects/${p.slug}`,
            source: hasUrl(p.github) ? p.github : null,
            demo: hasUrl(p.demo) ? p.demo : null,
        },
    }
})

/** "Kanoon-Mate AI Legal Assistance Platform" → "Kanoon-Mate", "Smart LMS (SaaS Platform)" → "Smart LMS". */
const shortTitle = (p) => SHORT_TITLES[p.slug] || p.title.replace(/\s*\(.*\)$/, '')

const SELECTED = new Set(RECRUITER_PROJECTS)
const RANKED_WITH_SELECTED_FIRST = [
    // The selected projects in this page's order, then the rest in site rank.
    ...RECRUITER_PROJECTS.map((slug) => bySlug.get(slug)),
    ...RANKED_PROJECTS.filter((p) => !SELECTED.has(p.slug)),
]
const NOTES = getPublishedBlogArchive()

const projectLink = (p) => ({ label: shortTitle(p), to: `/projects/${p.slug}` })

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const sentences = (text) => (text || '').split(/(?<=[.!?])\s+(?=[A-Z])/).map((x) => x.trim()).filter(Boolean)
const clip = (text, max = 170) => {
    const t = text.replace(/\s+/g, ' ').replace(/[.;,]\s*$/, '')
    if (t.length <= max) return `${t}.`
    return `${t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,;:]$/, '')}…`
}

/**
 * How a project used a technology, quoted from the project's own text (D-162):
 * the first key decision that names it, else the shortest sentence of its
 * architecture, solution or description that does (not a pipeline or a
 * stack list). Null when none names it,
 * so the page never claims more than the stack list says.
 */
function usageLine(p, terms) {
    const re = new RegExp(`(^|[^A-Za-z])(${terms.map(escapeRe).join('|')})([^A-Za-z]|$)`, 'i')
    // A pipeline ("A ↔ B → C") or a bare stack list says nothing about use.
    const explains = (x) => re.test(x) && !/[↔→➔]/.test(x) && (x.match(/,/g) || []).length < 5
    const decision = (p.keyDecisions || []).find(explains)
    if (decision) return clip(decision)
    const pool = [p.architecture, p.solution, p.description].flatMap(sentences).filter(explains)
    pool.sort((a, b) => a.length - b.length)
    return pool[0] ? clip(pool[0]) : null
}

const SKILL_EVIDENCE_LIMIT = 4

/**
 * Skill groups (D-160, evidence D-162). Every skill carries the projects whose
 * stack names it (or that the config lists in `uses`), selected projects first,
 * each with a usage line from its own text; and the group, once, the projects
 * that use any of its skills (the printed "Used in" line).
 */
export const RECRUITER_SKILL_GROUPS = RECRUITER_SKILLS.map((group) => {
    const used = new Map()
    const notes = []
    const skills = group.skills.map((skill) => {
        const match = new Set(skill.match.map((m) => m.toLowerCase()))
        const slugs = new Set(skill.uses || [])
        const terms = [...new Set([...skill.match, ...(skill.keys || [])])]
        const projects = RANKED_WITH_SELECTED_FIRST.filter((p) => slugs.has(p.slug) || p.techStack.some((t) => match.has(t.toLowerCase())))
        for (const p of projects) used.set(p.slug, p)
        const skillNotes = skill.notes
            ? NOTES.filter((x) => x.category === skill.notes).map((n) => ({ label: n.title, to: `/blog/${n.slug}`, excerpt: n.excerpt }))
            : []
        notes.push(...skillNotes)
        return {
            id: `${group.id}-${skill.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
            name: skill.name,
            total: projects.length,
            evidence: projects.slice(0, SKILL_EVIDENCE_LIMIT).map((p) => ({
                ...projectLink(p),
                slug: p.slug,
                selected: SELECTED.has(p.slug),
                how: terms.length ? usageLine(p, terms) : null,
            })),
            notes: skillNotes,
        }
    })
    // Keep the ranked order, not the order skills were scanned in.
    const projects = RANKED_WITH_SELECTED_FIRST.filter((p) => used.has(p.slug)).slice(0, 4).map(projectLink)
    return { id: group.id, title: group.title, skills, projects, notes }
})

/** Education: the degree (journeyData) and the minor (aboutData NOW). */
const minor = NOW.find((n) => /Minor/.test(n.title))
export const RECRUITER_EDUCATION = [
    {
        id: 'bca',
        title: bca.title,
        org: bca.organization,
        dates: 'September 2024 to 2027 (expected)',
        place: bca.location,
        status: bca.status,
        notes: 'Focus on AI, machine learning and full-stack web development.',
        link: null,
    },
    {
        id: 'minor',
        title: minor.title,
        org: minor.org,
        dates: null,
        place: 'Online',
        status: minor.status,
        notes: minor.meta,
        link: minor.certificate ? { href: minor.certificate, label: 'Programme certificate' } : null,
    },
]

const verifyLabel = (url) => {
    if (!url) return null
    if (/github\.com/.test(url)) return 'Source'
    if (/drive\.google|skills\.google|\/images\//.test(url)) return 'Certificate'
    return 'Live project'
}

const achievement = (e) => ({
    id: e.id,
    title: e.title,
    org: e.organization,
    date: e.dateLabel,
    note: e.metadata?.['Project Presented'] ? `Presented ${e.metadata['Project Presented']}` : null,
    link: e.certificateUrl ? { href: e.certificateUrl, label: verifyLabel(e.certificateUrl) } : null,
})

export const RECRUITER_ACHIEVEMENT_ENTRIES = pick(RECRUITER_ACHIEVEMENTS, byJourneyId).map(achievement)
export const RECRUITER_CERTIFICATION_ENTRIES = pick(RECRUITER_CERTIFICATIONS, byJourneyId).map(achievement)

/** Published engineering notes, newest first (blogsData selectors). */
export const RECRUITER_NOTES = NOTES.map((n) => ({
    slug: n.slug,
    title: n.title,
    excerpt: n.excerpt,
    readTime: n.readTime,
    date: n.date,
    publishedDate: n.publishedDate,
    category: n.category,
}))

/** Profiles: the same links and handles the Contact page lists. */
const PROFILE_LINKS = {
    GitHub: { href: siteStatus.links.github, handle: '@ggauravky', note: 'Code, projects and open source' },
    LinkedIn: { href: 'https://www.linkedin.com/in/gauravky/', handle: '@gauravky', note: 'Professional updates and experience' },
    LeetCode: { href: 'https://leetcode.com/u/gauravky/', handle: '@gauravky', note: 'Problem solving and DSA' },
    GeeksforGeeks: { href: 'https://www.geeksforgeeks.org/profile/gauravky', handle: '@gauravky', note: 'DSA notes and practice' },
    Kaggle: { href: 'https://www.kaggle.com/kgauravky', handle: '@kgauravky', note: 'ML notebooks and data experiments' },
}
export const RECRUITER_PROFILE_ENTRIES = RECRUITER_PROFILES.map((label) => ({ label, ...PROFILE_LINKS[label] }))

export const RECRUITER_CONTACT = {
    email: siteStatus.email,
    resumeUrl: siteStatus.resumeUrl,
    resumeMeta: 'PDF, 120 KB',
    enquiry: `mailto:${siteStatus.email}?subject=${encodeURIComponent('Hiring enquiry')}`,
}
