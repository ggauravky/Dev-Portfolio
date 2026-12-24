// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Structured records (D-134): the authoritative facts behind counts, filters,
// rankings by date and comparisons. Built by the index builder from the same
// data as the retrieval chunks (src/data/* and lib/chat/knowledge-base.json)
// and stored in corpus-index.json (`records`), so a request never re-reads the
// data files and the cache version changes whenever a record does.
//
// Technologies are normalised to canonical tags ("MongoDB Atlas", "Mongoose"
// → mongodb; "React 18", "Next.js 16" → react). A stack the records describe
// only vaguely ("see repository", "not independently verified") is marked
// undocumented: absence from it proves nothing.

import LICENCES from './licences.json' with { type: 'json' }
import { isLiveLink } from '../../src/lib/linkStatus.js'

// ── Technology tags ────────────────────────────────────────────────────────
// [tag, label, pattern]. Order matters only for display.
export const TECH = [
    ['react', 'React', /\breact(\.?js)?\b|\bnext\.?js\b|\breact\s*\d+/i],
    ['nextjs', 'Next.js', /\bnext\.?js\b/i],
    ['vue', 'Vue', /\bvue(\.?js)?\b/i],
    ['typescript', 'TypeScript', /\btypescript\b|\bts\b/i],
    ['javascript', 'JavaScript', /\bjavascript\b|\bjs\b|full-stack javascript/i],
    ['html', 'HTML/CSS', /\bhtml5?\b/i],
    ['tailwind', 'Tailwind CSS', /\btailwind/i],
    ['redux', 'Redux', /\bredux/i],
    ['node', 'Node.js', /\bnode(\.?js)?\b/i],
    ['express', 'Express', /\bexpress(\.?js)?\b/i],
    ['mongodb', 'MongoDB', /\bmongo(db)?\b|\bmongoose\b|\bmern\b/i],
    ['postgresql', 'PostgreSQL', /\bpostgres(ql)?\b|\bneon\b/i],
    ['mysql', 'MySQL', /\bmysql\b/i],
    ['sqlite', 'SQLite', /\bsqlite\b/i],
    ['prisma', 'Prisma', /\bprisma\b/i],
    ['python', 'Python', /\bpython\b|\bflask\b|\bfastapi\b|\bdjango\b|\bstreamlit\b|\bpandas\b|\bscikit/i],
    ['flask', 'Flask', /\bflask\b/i],
    ['fastapi', 'FastAPI', /\bfastapi\b/i],
    ['streamlit', 'Streamlit', /\bstreamlit\b/i],
    ['socketio', 'Socket.IO', /\bsocket\.?io\b|websockets?/i],
    ['jwt', 'JWT', /\bjwt\b/i],
    ['oauth', 'OAuth', /\boauth/i],
    ['clerk', 'Clerk', /\bclerk\b/i],
    ['razorpay', 'Razorpay', /\brazorpay\b/i],
    ['cloudinary', 'Cloudinary', /\bcloudinary\b/i],
    ['opencv', 'OpenCV', /\bopencv\b/i],
    ['scikit', 'scikit-learn', /\bscikit|sklearn|randomforest|logistic regression|\bknn\b|k-means/i],
    ['gemini', 'Gemini', /\bgemini\b/i],
    ['whisper', 'Whisper', /\bwhisper\b/i],
    ['langchain', 'LangChain', /\blangchain\b/i],
    ['ffmpeg', 'FFmpeg', /\bffmpeg\b/i],
    ['ytdlp', 'yt-dlp', /\byt-dlp\b/i],
    ['vercel', 'Vercel', /\bvercel\b/i],
    ['render', 'Render', /\brender\b/i],
    ['docker', 'Docker', /\bdocker\b/i],
    ['chrome', 'Chrome extension', /\bchrome extension|manifest v3\b/i],
]
// Groups visitors ask about as one thing.
const AI_STACK = /\bgemini|openai|whisper|langchain|\brag\b|\bllm|ollama|chromadb|sentence transformers|elevenlabs|sarvam|bge-m3|mistral|ai\/llm/i
const ML_STACK = /scikit|sklearn|tensorflow|pytorch|yolo|opencv|randomforest|regression|\bknn\b|k-means|pca|adaboost|decision trees/i
const BACKEND_STACK = /\bnode|express|flask|fastapi|django|prisma|postgres|mongo|mysql|sqlite|socket\.io|\bapi\b/i
const FRONTEND_STACK = /\breact|next\.?js|vue|tailwind|html|redux|vite/i

export const TECH_LABEL = Object.fromEntries([...TECH.map(([tag, label]) => [tag, label]),
    ['ai', 'AI (LLM, speech or RAG tooling)'], ['ml', 'machine learning'], ['backend', 'a backend'], ['frontend', 'a web frontend']])

/** Canonical tags of a stack (list of strings), with the derived groups. */
export function techTags(stack, category = '') {
    const text = (Array.isArray(stack) ? stack : [stack]).join(' , ')
    const tags = new Set(TECH.filter(([, , re]) => re.test(text)).map(([tag]) => tag))
    if (AI_STACK.test(text) || /\b(ai|llm|rag|generative)\b/i.test(category)) tags.add('ai')
    if (ML_STACK.test(text) || /machine learning|computer vision|\bml\b/i.test(category)) tags.add('ml')
    if (BACKEND_STACK.test(text)) tags.add('backend')
    if (FRONTEND_STACK.test(text)) tags.add('frontend')
    return tags
}

const VAGUE_STACK = /see repository|not independently verified|exact .*(unverified|not verified)|specific version not verified|implementation unverified/i

/** "public_repository_documented" → a class the answers can explain. */
export function statusClass(status) {
    const s = String(status || '')
    if (/concept|idea/.test(s)) return 'idea'
    if (/user_reported|unverified|not_independently/.test(s)) return 'owner-reported'
    if (/historical/.test(s)) return 'historical'
    if (/limited/.test(s)) return 'limited'
    return 'documented'
}
export const STATUS_TEXT = {
    documented: 'documented in a public repository',
    historical: 'an earlier portfolio case study (historical)',
    'owner-reported': 'described by Gaurav; not independently verified',
    idea: 'an idea or concept Gaurav described',
    limited: 'a public repository with limited documentation',
}

// Known-dead links (src/lib/linkStatus.js) count as no link: never offered.
const realUrl = (url) => (/^https?:\/\//.test(String(url || '')) && isLiveLink(url) ? String(url) : '')
const SLUG_OF = { 'linkedin-clone': 'mern-linkedin-clone' }

// What each public repository's own LICENSE file says (scripts/sync-licences.mjs).
const licenceOf = (github) => {
    const repo = github.match(/github\.com\/ggauravky\/([^/?#]+)/i)?.[1]?.replace(/\.git$/, '').toLowerCase()
    return (repo && LICENCES.repos[repo]) || ''
}

/**
 * Project records: one per knowledge-base project, merged with its site
 * project when it has a page. `aliases`: group → names (from corpus.js).
 */
export function projectRecords({ kb, projects = [], aliases = {}, caseStudySlugs = [] }) {
    const site = new Map(projects.map((p) => [p.slug, p]))
    const studies = new Set(caseStudySlugs)
    return (kb?.projects || []).map((p, order) => {
        const group = SLUG_OF[p.id] || p.id
        const page = site.get(group)
        const stack = [...new Set([...(p.technology_stack || []), ...(page?.techStack || [])])]
        const team = page?.team?.length ? page.team.length : (p.collaborators || []).length ? (p.collaborators || []).length + 1 : 0
        const members = teamMembers(page, p)
        return {
            group,
            // The site's own case study goes by its page title.
            name: group === 'dev-portfolio' && page ? page.title : p.name,
            aliases: aliases[group] || [p.name],
            order,
            onSite: Boolean(page),
            caseStudy: studies.has(group),
            url: page ? `/projects/${group}` : realUrl(p.github_url),
            github: realUrl(p.github_url || page?.github),
            live: realUrl(p.live_demo_url || page?.demo),
            category: p.category || (page?.categories || []).join(', '),
            stack,
            stackDocumented: !(stack.length <= 2 && stack.some((s) => VAGUE_STACK.test(s))),
            tags: [...techTags(stack, p.category || '')],
            status: p.current_status || '',
            statusClass: statusClass(p.current_status),
            collaborative: Boolean(page?.isCollaborative) || team > 1,
            teamSize: team || null,
            // V4 (D-170): the people the portfolio itself lists, with their
            // listed role and public link. `teamSource` says where the list came
            // from; an empty list means "none listed", never "solo".
            team: members.list,
            teamSource: members.source,
            solo: markedSolo(page),
            year: page?.year ? String(page.year) : '',
            licence: licenceOf(realUrl(p.github_url || page?.github)),
            summary: String(p.summary || page?.description || '').slice(0, 300),
            planned: (p.planned_or_future_features || []).length,
            plannedFeatures: (p.planned_or_future_features || []).map((f) => String(f).slice(0, 160)).slice(0, 8),
            screenshots: (page?.screenshots || []).length,
        }
    })
}

export const OWNER_NAME = 'Gaurav Kumar Yadav'

/** Whether the project data itself says it was built alone. */
export const markedSolo = (project) => !project?.isCollaborative && /\bsolo project\b/i.test(project?.caseStudy?.role || '')

/** Who built a project, in one sentence, from its data (D-244). Never "solo" unless it is marked. */
export function authorLine({ team = [], solo = false }) {
    const others = team.filter((m) => m.name !== OWNER_NAME)
    const withRole = (m) => `${m.name}${m.role ? ` (${m.role})` : ''}`
    if (others.length) return `Built by a team: ${[team.find((m) => m.name === OWNER_NAME) || { name: OWNER_NAME }, ...others].map(withRole).join(', ')}.`
    return solo ? `Built by ${OWNER_NAME} on his own.` : `Built by ${OWNER_NAME}. No teammates are listed.`
}

/**
 * Team members as listed on the project page (src/data/projectsData.js
 * `team`), else the knowledge base's `collaborators` (plus Gaurav). Only
 * names, roles and public links the site already shows.
 */
function teamMembers(page, kbProject) {
    const clean = (m) => ({
        name: String(m?.name || '').trim(),
        role: String(m?.role || '').trim(),
        url: realUrl(m?.portfolio || m?.url || ''),
    })
    if (page?.isCollaborative && Array.isArray(page.team) && page.team.length) {
        return { list: page.team.map(clean).filter((m) => m.name), source: 'portfolio' }
    }
    const kb = (kbProject?.collaborators || []).map(clean).filter((m) => m.name)
    if (kb.length) {
        const list = kb.some((m) => m.name === OWNER_NAME) ? kb : [{ name: OWNER_NAME, role: '', url: '' }, ...kb]
        return { list, source: 'knowledge-base' }
    }
    return { list: [], source: 'none' }
}

// ── Articles (V4, D-170) ────────────────────────────────────────────────────
// Every published article's metadata, outline, figures (numbered exactly as
// the page numbers them: reading order, the cover excluded, first use wins;
// src/components/blog/StructuredArticleContent.jsx), tables and references.

const clip = (text, n) => {
    const s = String(text || '').replace(/\s+/g, ' ').trim()
    return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s
}
const isoDay = (value) => {
    const t = Date.parse(value || '')
    return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : ''
}

export function articleRecord(post) {
    const images = new Map((post.images || []).map((img) => [img.id, img]))
    const figures = []
    const tables = []
    const sections = []
    for (const section of post.sections || []) {
        const subheadings = []
        for (const block of section.blocks || []) {
            if (block.type === 'subheading' && block.text) subheadings.push(clip(block.text, 120))
            if (block.type === 'image' && block.imageId !== post.coverImageId && images.has(block.imageId) && !figures.some((f) => f.id === block.imageId)) {
                const img = images.get(block.imageId)
                figures.push({
                    n: figures.length + 1, id: img.id, section: section.title, sectionId: section.id,
                    caption: clip(img.caption, 400), alt: clip(img.alt, 400), credit: clip(img.credit, 200),
                    usageRights: clip(img.usageRights || '', 240), sourceUrl: realUrl(img.sourceUrl),
                })
            }
            if (block.type === 'table' && Array.isArray(block.rows)) {
                tables.push({
                    n: tables.length + 1, section: section.title, caption: clip(block.caption, 200),
                    columns: (block.columns || []).map((c) => clip(c, 60)),
                    rows: block.rows.slice(0, 20).map((r) => (Array.isArray(r) ? r : []).map((c) => clip(c, 160))),
                })
            }
        }
        sections.push({ id: section.id, title: section.title, subheadings })
    }
    const cover = images.get(post.coverImageId)
    return {
        group: `blog:${post.slug}`,
        slug: post.slug,
        title: post.title,
        subtitle: clip(post.subtitle, 240),
        excerpt: clip(post.excerpt, 300),
        author: String(post.author || '').trim(),
        published: isoDay(post.publishedDate || post.date),
        updated: isoDay(post.updatedDate),
        readTime: post.readTime || '',
        category: post.category || '',
        tags: (post.tags || []).slice(0, 12),
        status: post.status || 'published',
        url: `/blog/${post.slug}`,
        sections,
        figures,
        tables,
        cover: cover ? { caption: clip(cover.caption, 300), credit: clip(cover.credit, 200), usageRights: clip(cover.usageRights || '', 240) } : null,
        references: (post.references || []).map((r, i) => ({
            n: i + 1, title: clip(r.title, 200), publisher: clip(r.publisher, 80), url: realUrl(r.url),
        })),
        disclaimer: clip(post.disclaimer, 600),
    }
}

export const journeyRecords = (journey = []) => journey.map((e) => ({
    id: e.id, title: e.title, organization: e.organization || '', date: e.date || '', dateLabel: e.dateLabel || '',
    category: e.category || '', status: e.status || '', url: `/journey#${e.id}`,
}))

const priceRange = (label) => {
    const n = [...String(label || '').matchAll(/(\d[\d,]*)/g)].map((m) => Number(m[1].replace(/,/g, '')))
    return n.length ? { min: Math.min(...n), max: Math.max(...n) } : { min: null, max: null }
}
const strings = (list, n = 8, chars = 160) => (Array.isArray(list) ? list : []).map((x) => clip(typeof x === 'string' ? x : x?.text || x?.title || '', chars)).filter(Boolean).slice(0, n)
export const serviceRecords = (services = []) => services.map((s) => ({
    slug: s.slug, title: s.title, priceLabel: s.priceLabel || '', ...priceRange(s.priceLabel), url: s.path,
    // V4 (D-170): what the service page itself lists.
    group: `service:${s.slug}`,
    category: s.category || '',
    summary: clip(s.summary, 300),
    deliverables: strings(s.exactDeliverables?.length ? s.exactDeliverables : s.deliverables),
    youProvide: strings(s.youProvide),
    bestFor: strings(s.bestFor),
    deliveryWindow: clip(s.deliveryWindow, 160),
    supportLevel: clip(s.supportLevel, 160),
}))

/**
 * Integrity of the records the exact answers rely on (V4, D-170). Returns a
 * list of problems (empty when sound); the index builder and its build-time
 * check refuse an index with any.
 */
export function validateRecords(records) {
    const errors = []
    for (const p of records?.projects || []) {
        if (p.collaborative && !(p.team || []).length) errors.push(`project ${p.group}: marked collaborative but lists no team members`)
        for (const m of p.team || []) if (!m.name || !m.role) errors.push(`project ${p.group}: a team member without a name or role`)
        if (!p.name) errors.push(`project ${p.group}: no name`)
    }
    for (const a of records?.articles || []) {
        if (!a.title) errors.push(`article ${a.slug}: no title`)
        if (!a.author) errors.push(`article ${a.slug}: no author`)
        if (!a.published) errors.push(`article ${a.slug}: no publication date`)
        a.figures.forEach((f, i) => {
            if (f.n !== i + 1) errors.push(`article ${a.slug}: figure numbers are not 1..n`)
            if (!f.caption && !f.alt) errors.push(`article ${a.slug}: Figure ${f.n} has no caption or description`)
        })
        for (const r of a.references) if (!r.title) errors.push(`article ${a.slug}: reference ${r.n} has no title`)
    }
    for (const s of records?.services || []) {
        if (!s.priceLabel || s.min === null) errors.push(`service ${s.slug}: no price`)
    }
    return errors
}

/** One line for a preview card: the first sentence, at most 140 characters. */
function cardLine(text) {
    const first = String(text).match(/^.*?[.!?](?=\s|$)/)?.[0] || String(text)
    return first.length <= 140 ? first : `${first.slice(0, 139).replace(/\s+\S*$/, '')}…`
}

/** All records for the index. */
export function buildRecords({ kb, projects, journey, services, blogs = [], aliases, caseStudySlugs, linkedSkills = [], projectLines = {} }) {
    return {
        projects: projectRecords({ kb, projects, aliases, caseStudySlugs })
            .map((p) => ({ ...p, ...(projectLines[p.group] ? { line: cardLine(projectLines[p.group]) } : {}) })),
        skills: linkedSkills,
        journey: journeyRecords(journey),
        services: serviceRecords(services),
        articles: blogs.filter((b) => b.status === 'published' || b.status === 'preview').map(articleRecord),
        github: kb?.github ? {
            reposIndexed: kb.github.public_repositories_indexed ?? null,
            snapshot: kb.github.snapshot_date || '',
            profile: kb.github.profile_url || '',
        } : null,
        listedOnSite: projects.length,
    }
}
