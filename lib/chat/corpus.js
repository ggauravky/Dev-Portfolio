// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Turns the site's own data into retrieval chunks (D-100). One chunk per
// project, journey entry, skill group and service, one per blog-post section,
// plus the live status, and the owner's knowledge base (lib/chat/knowledge.js,
// D-109). Facts come only from these sources; nothing is written here by hand.

import { createHash } from 'node:crypto'
import { hireChunks, knowledgeChunks, offSiteProjects, olderPosts } from './knowledge.js'
import { authorLine, markedSolo, articleRecord, buildRecords } from './records.js'
import { helpChunks } from './siteHelp.js'
import { withoutUnavailableLinks } from '../../src/lib/linkStatus.js'

const join = (parts) => parts.filter((part) => part && String(part).trim()).join('\n')
const list = (label, items) => (Array.isArray(items) && items.length
    ? `${label}: ${items.map((item) => (typeof item === 'string' ? item : item?.name || item?.title || '')).filter(Boolean).join('; ')}`
    : '')
// `#` is the data's "no link" placeholder.
const line = (label, value) => (value && value !== '#' ? `${label}: ${value}` : '')

/** First sentence, at most ~200 characters, cut on a word boundary. */
export function firstSentence(text, max = 200) {
    const flat = String(text || '').replace(/\s+/g, ' ').trim()
    const sentence = flat.match(/^.{20,}?[.!?](?=\s|$)/)?.[0] || flat
    return sentence.length > max ? `${sentence.slice(0, max).replace(/\s+\S*$/, '')}…` : sentence
}

export const hashText = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)

function projectChunk(project) {
    const team = authorLine({ team: project.isCollaborative ? project.team || [] : [], solo: markedSolo(project) })
    return {
        id: `project:${project.slug}`,
        type: 'project',
        group: project.slug,
        title: project.title,
        url: `/projects/${project.slug}`,
        summary: firstSentence(project.description),
        text: join([
            project.title,
            project.description,
            team,
            list('Categories', project.categories),
            list('Tech stack', project.techStack),
            line('Problem', project.problem),
            line('Solution', project.solution),
            list('Main features', project.features),
            line('My role', project.caseStudy?.role),
            line('Hardest challenge', project.caseStudy?.challenge),
            line('Result', project.caseStudy?.result),
            line('What I would do differently', project.caseStudy?.differently),
            list('How it works', project.howItWorks),
            line('Architecture', project.architecture),
            list('Key decisions', project.keyDecisions),
            list('Lessons learned', project.lessonsLearned),
            list('Limitations', project.limitations),
            line('Live demo', project.demo),
            line('Source code', project.github),
        ]),
    }
}

/** How this site works, one chunk per section of its case study (D-241). */
const studyChunk = (slug) => (piece) => ({
    id: `study:${piece.id}`,
    type: 'project',
    group: slug,
    title: `Portfolio Website: ${piece.title}`,
    url: `/projects/${slug}#${piece.id}`,
    summary: firstSentence(piece.text),
    text: join([`How this website (Gaurav's portfolio) works. ${piece.title}`, piece.text]),
})

function journeyChunk(entry) {
    return {
        id: `journey:${entry.id}`,
        type: 'journey',
        group: `journey:${entry.id}`,
        title: entry.title,
        url: `/journey#${entry.id}`,
        // For date questions resolved in code ("the hackathon before that").
        meta: { date: entry.date || '', category: entry.category || '' },
        summary: firstSentence(entry.description),
        text: join([
            `${entry.title}${entry.organization ? `, ${entry.organization}` : ''}`,
            line('When', entry.dateLabel || entry.date),
            line('Category', entry.category),
            line('Status', entry.status),
            line('Where', entry.location),
            line('Duration', entry.duration),
            entry.description,
            line('Objectives', entry.objectives),
            line('Outcomes', entry.outcomes),
            list('What Gaurav learned', entry.whatILearned),
            list('Skills', entry.skills),
            list('Technologies', entry.technologies),
        ]),
    }
}

function skillChunk(group) {
    return {
        id: `skills:${group.id}`,
        type: 'skills',
        group: 'skills',
        title: `Skills: ${group.title}`,
        url: '/#skills',
        summary: group.note,
        text: join([`Skills: ${group.title}`, group.note, list(group.title, group.skills)]),
    }
}

function serviceChunk(service) {
    const faq = (service.pricingFaq || []).map((item) => `Q: ${item.question} A: ${item.answer}`)
    return {
        id: `service:${service.slug}`,
        type: 'service',
        group: `service:${service.slug}`,
        title: service.title,
        url: service.path,
        summary: `${firstSentence(service.summary)}${service.priceLabel ? ` Price: ${service.priceLabel}.` : ''}`,
        text: join([
            `Service: ${service.title} (${service.category || 'Services'})`,
            line('Price', service.priceLabel),
            service.summary,
            line('Outcome', service.outcomePromise),
            list('Features', service.features),
            list('Deliverables', service.deliverables),
            list('Best for', service.bestFor),
            list('Client provides', service.youProvide),
            line('Delivery', service.deliveryWindow || service.timeline),
            line('Support', service.supportLevel),
            ...faq,
            'Booking: sign in, then book and pay on the site at /booknow.',
        ]),
    }
}

const blockText = (block) => [block?.text, ...(Array.isArray(block?.items) ? block.items.map((i) => (typeof i === 'string' ? i : i?.text)) : [])]
    .filter(Boolean)
    .join('\n')

// V4 (D-170): tables and figures are part of a section's text (they were
// left out before, so "what does Table 1 say" had no evidence), and every
// article has a metadata chunk (author, dates, outline, references, disclaimer).
const tableText = (t) => [
    `Table ${t.n}${t.caption ? `: ${t.caption}` : ''}`,
    t.columns.length ? t.columns.join(' | ') : '',
    // Rows start with "|": left out of keyword scoring (retrieve.js prepareIndex).
    ...t.rows.map((r) => `| ${r.join(' | ')} |`),
].filter(Boolean).join('\n')
const figureText = (f) => `Figure ${f.n} (section "${f.section}"): ${firstSentence(f.caption || f.alt)}`

function blogChunks(post) {
    const record = articleRecord(post)
    const sections = (post.sections || []).map((section) => ({
        id: `blog:${post.slug}#${section.id}`,
        type: 'blog',
        group: `blog:${post.slug}`,
        title: `${post.title}: ${section.title.replace(/^\d+\.\s*/, '')}`,
        url: `/blog/${post.slug}`,
        summary: firstSentence((section.blocks || []).map(blockText).find(Boolean)),
        text: join([
            `Blog post "${post.title}" (${post.date || post.publishedDate}). Section: ${section.title}`,
            ...(section.blocks || []).map((block) => blockText(block)),
            ...record.tables.filter((t) => t.section === section.title).map(tableText),
        ]),
    }))
    const meta = {
        id: `blog:${post.slug}#about`,
        type: 'blog',
        group: `blog:${post.slug}`,
        title: `${post.title}: About this article`,
        url: `/blog/${post.slug}`,
        summary: `Written by ${record.author || 'Gaurav Kumar Yadav'}${record.published ? `, published ${record.published}` : ''}.`,
        text: join([
            `Blog post "${post.title}". Author: ${record.author || 'not stated'}. Published: ${record.published || 'not stated'}.${record.updated ? ` Updated: ${record.updated}.` : ''}${record.readTime ? ` Reading time: ${record.readTime}.` : ''}`,
            record.subtitle ? `Subtitle: ${record.subtitle}` : '',
            `Category: ${record.category || 'none'}. Tags: ${record.tags.join(', ') || 'none'}.`,
            `Sections: ${record.sections.map((s) => s.title).join('; ')}.`,
            // Kept short: the full figure, table and reference records answer
            // exact questions in code (facts.js); a long chunk would skew keyword scores.
            record.figures.length ? `Figures: ${record.figures.map(figureText).join(' ')}` : 'No numbered figures.',
            record.tables.length ? `Tables: ${record.tables.map((t) => `Table ${t.n}${t.caption ? ` (${t.caption})` : ''}`).join('; ')}.` : '',
            record.references.length ? `It cites ${record.references.length} sources, from publishers including ${[...new Set(record.references.map((r) => r.publisher).filter(Boolean))].slice(0, 6).join(', ')}.` : 'No references listed.',
            record.disclaimer ? `Disclaimer: ${record.disclaimer}` : '',
        ]),
    }
    return [meta, ...sections]
}

function statusChunk(siteStatus, profiles = []) {
    const availability = siteStatus?.availability
    return {
        id: 'about:status',
        type: 'about',
        group: 'contact',
        title: 'Availability and contact',
        url: '/about',
        summary: `${availability?.label ? `${availability.label}. ` : ''}${siteStatus?.email ? `Email: ${siteStatus.email}.` : ''}`,
        text: join([
            'Availability and contact',
            availability ? `Availability: ${availability.available ? 'available' : 'not available'}. ${availability.label || ''}` : '',
            line('Email', siteStatus?.email),
            profiles.length ? '' : line('GitHub', siteStatus?.links?.github),
            profiles.length ? '' : line('LinkedIn', siteStatus?.links?.linkedin),
            line('Resume', siteStatus?.resumeUrl),
            ...profiles.filter((p) => p.id !== 'email').map((p) => line(p.label, p.id === 'phone' ? formatPhone(p.value) : p.url)),
            'Contact is by email. Paid services: /services.',
        ]),
    }
}

// ── Overview chunks (D-107) ───────────────────────────────────────────────
// List questions ("which projects were team builds?", "what has he done in
// 2025?") need the whole set in one place; per-item chunks can't answer them.
// Built only from the same data; they get a larger context budget.
const OVERVIEW_CONTEXT_CHARS = 2600

function projectsOverview(projects, caseStudySlugs, offSite = []) {
    const bySlug = new Map(projects.map((p) => [p.slug, p]))
    const cases = caseStudySlugs.map((slug) => bySlug.get(slug)).filter(Boolean)
    const team = projects.filter((p) => p.isCollaborative)
    const solo = projects.filter((p) => !p.isCollaborative)
    return {
        id: 'overview:projects',
        type: 'overview',
        title: 'All projects',
        url: '/projects',
        contextChars: OVERVIEW_CONTEXT_CHARS,
        summary: `${projects.length} projects on the site, ${cases.length} with full case studies.`,
        group: 'overview:projects',
        text: join([
            `All of Gaurav's projects: ${projects.length} on the site.`,
            cases.length ? `Case studies, in Gaurav's own ranking (strongest first): ${cases.map((p, i) => `${i + 1}. ${p.title}`).join('; ')}.` : '',
            `Team projects (${team.length}): ${team.map((p) => p.title).join('; ')}.`,
            `Built by Gaurav, with no teammates listed (${solo.length}): ${solo.map((p) => p.title).join('; ')}.`,
            `Marked as solo work: ${solo.filter(markedSolo).map((p) => p.title).join('; ')}.`,
            offSite.length ? `Not on the Projects page but in Gaurav's records (${offSite.length}), with status: ${offSite.map((p) => `${p.name} (${p.status})`).join('; ')}.` : '',
            'Each project on the site with its categories:',
            ...projects.map((p) => `- ${p.title} (${(p.categories || []).join(', ') || 'uncategorised'}; ${p.isCollaborative ? 'team' : markedSolo(p) ? 'solo' : 'no teammates listed'})`),
        ]),
    }
}

// "2025-07-20" → "Jul 2025", read from the ISO string (no time-zone shift).
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthOf = (iso) => {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})/)
    return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : 'undated'
}

function journeyOverview(journey) {
    const years = new Map()
    for (const entry of [...journey].sort((a, b) => String(b.date).localeCompare(String(a.date)))) {
        const year = String(entry.date || '').slice(0, 4) || 'Undated'
        if (!years.has(year)) years.set(year, [])
        years.get(year).push(entry)
    }
    const now = journey.filter((e) => e.status === 'In Progress')
    return {
        id: 'overview:journey',
        type: 'overview',
        title: 'Journey timeline',
        url: '/journey',
        contextChars: OVERVIEW_CONTEXT_CHARS,
        summary: `${journey.length} entries: education, internships, hackathons, courses and community work.`,
        group: 'overview:journey',
        text: join([
            `Gaurav's journey: ${journey.length} entries, newest first.`,
            now.length ? `In progress now: ${now.map((e) => e.title).join('; ')}.` : '',
            ...[...years.entries()].map(([year, entries]) => `${year}: ${entries.map((e) => `${e.title} (${monthOf(e.date)}, ${e.category}${e.status && e.status !== 'Completed' ? `, ${e.status}` : ''})`).join('; ')}.`),
        ]),
    }
}

function servicesOverview(services) {
    return {
        id: 'overview:services',
        type: 'overview',
        title: 'All services',
        url: '/services',
        summary: `${services.length} paid services, booked on the site.`,
        group: 'overview:services',
        text: join([
            `Gaurav offers ${services.length} services, booked and paid on the site (/booknow):`,
            ...services.map((s) => `- ${s.title}: ${s.priceLabel || 'price on the page'}. ${firstSentence(s.summary)}`),
        ]),
    }
}

function blogOverview(blogs, older = []) {
    return {
        id: 'overview:blog',
        type: 'overview',
        title: 'Blog posts',
        url: '/blog',
        summary: `${blogs.length} published posts.`,
        group: 'overview:blog',
        text: join([
            `Gaurav's blog: ${blogs.length} posts.`,
            ...blogs.map((b) => `- "${b.title}" (${b.date || b.publishedDate}): ${firstSentence(b.excerpt || b.subtitle || '')}`),
            older.length ? `Older posts from an earlier version of the site (not on the blog index now): ${older.map((t) => `"${t}"`).join('; ')}.` : '',
        ]),
    }
}

/**
 * The owner's public profiles and contact routes: the "social-*" entries of
 * the site's search (src/data/commandRegistry.js). → [{ id, label, url, value }]
 */
export const profilesFrom = (commands = []) => commands.filter((c) => c.id.startsWith('social-')).map(({ id, title, url }) => {
    const kind = id.slice('social-'.length)
    return {
        id: kind,
        label: { email: 'Email', phone: 'Phone / WhatsApp' }[kind] || title.replace(/\s*Profile$/, ''),
        url,
        value: url.replace(/^mailto:/, '').replace(/^tel:/, ''),
    }
})

/** "+918542036499" → "+91 85420 36499" (Indian mobile grouping), else as is. */
export const formatPhone = (value) => (/^\+91\d{10}$/.test(value) ? `+91 ${value.slice(3, 8)} ${value.slice(8)}` : value)

/** The case-study ranking from src/lib/projects.js, read as text (that module
 *  uses extensionless imports, so plain Node can't load it). */
export function parseCaseStudySlugs(source) {
    const block = String(source || '').match(/CASE_STUDY_SLUGS\s*=\s*\[([\s\S]*?)\]/)
    return block ? [...block[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]) : []
}

/**
 * Build every chunk from already-imported data. Pure, so tests and the
 * staleness check can call it without the network. Returns { chunks, aliases }.
 */
export function buildCorpus({ projects = [], journey = [], skillGroups = [], services = [], blogs = [], siteStatus = null, caseStudySlugs = [], kb = null, profiles = [], linkedSkills = [], projectLines = {}, study = null }) {
    const slugs = projects.map((p) => p.slug)
    const knowledge = knowledgeChunks(kb, slugs)
    // Site project titles are names too.
    const aliases = { ...knowledge.aliases }
    for (const p of projects) aliases[p.slug] = [...new Set([p.title, p.title.split(/[:(]/)[0].trim(), ...(aliases[p.slug] || [])])].filter((n) => n.length >= 4)
    // Services and journey entries are named things too ("the Full Stack
    // Development service", "TechX26 Hackathon"): a question naming one stands on its own.
    // A service only with the word "service": "frontend development" alone is a skill.
    for (const s of services) aliases[`service:${s.slug}`] = [`${s.title} service`]
    for (const e of journey) aliases[`journey:${e.id}`] = [e.title].filter((n) => n && n.length >= 8)
    const built = [
        ...(siteStatus ? [statusChunk(siteStatus, profiles)] : []),
        ...(projects.length ? [projectsOverview(projects, caseStudySlugs, offSiteProjects(kb, slugs))] : []),
        ...(journey.length ? [journeyOverview(journey)] : []),
        ...(services.length ? [servicesOverview(services)] : []),
        ...(blogs.length ? [blogOverview(blogs, olderPosts(kb))] : []),
        ...projects.map(projectChunk),
        ...(study?.pieces || []).map(studyChunk(study?.slug)),
        ...journey.map(journeyChunk),
        ...skillGroups.map(skillChunk),
        ...services.map(serviceChunk),
        ...blogs.flatMap(blogChunks),
        ...knowledge.chunks,
        ...helpChunks({ services, siteStatus, profiles }),
        ...hireChunks(kb, {
            services, siteSlugs: slugs, availability: siteStatus?.availability?.label || '',
        }),
    ]
    // Known-dead links (src/lib/linkStatus.js) never reach the assistant: the
    // data keeps them, the retrieval text says the link is unavailable.
    // Every string field (text, summary, FAQ answers): the note has no quote,
    // so the JSON stays valid.
    const scrub = (value) => JSON.parse(withoutUnavailableLinks(JSON.stringify(value)))
    const chunks = built.map(scrub)
    return {
        // Structured facts for counts, filters and comparisons (D-134).
        records: scrub(buildRecords({ kb, projects, journey, services, blogs, aliases, caseStudySlugs, linkedSkills, projectLines })),
        profiles: profiles.map((p) => ({ ...p, value: p.id === 'phone' ? formatPhone(p.value) : p.value })),
        chunks: chunks.map((chunk) => ({ ...chunk, hash: hashText(`${chunk.title}
${chunk.url}
${chunk.summary}
${chunk.status || ''}
${chunk.text}`) })),
        aliases,
    }
}

export const buildChunks = (data) => buildCorpus(data).chunks

// Bump when the index's shape, or what the runtime reads from it, changes.
export const CORPUS_SCHEMA = 5 // 5: skills and one-line summaries for links and cards (D-237); 3: structured `records` (D-134); 4: team, article and service records, article tables/figures/metadata (D-170)

/** Every FAQ question and alternate phrasing, as keys to embed (D-109). */
export const faqKeysOf = (chunks) => chunks
    .filter((c) => c.faq)
    .flatMap((c) => [c.faq.question, ...c.faq.alternates].map((text) => ({ chunkId: c.id, text, hash: hashText(`q:${text}`) })))

/**
 * The index version (D-113): changes when anything the runtime reads changes,
 * chunk texts, FAQ keys, project names, profiles, or the schema. The build
 * check fails while the committed index has another version, and the answer
 * cache is keyed by it, so a changed fact never comes back from the cache.
 */
export const corpusVersion = ({ chunks, faqKeys, aliases, profiles, records = null }) => hashText([
    `schema:${CORPUS_SCHEMA}`,
    ...chunks.map((c) => c.hash),
    ...faqKeys.map((k) => k.hash),
    JSON.stringify(aliases),
    JSON.stringify(profiles),
    JSON.stringify(records),
].join(''))

/** Load the real data (Node only; used by the index builder and the build check). */
export async function loadSiteData(root = new URL('../../', import.meta.url)) {
    const { readFile } = await import('node:fs/promises')
    const at = (path) => new URL(path, root).href
    const [{ projectsData }, { journeyData }, { skillGroups }, { servicesData }, blogs, { siteStatus }, kb, { STUDY_SLUG }, { studyPieces }] = await Promise.all([
        import(at('src/data/projectsData.js')),
        import(at('src/data/journeyData.js')),
        import(at('src/data/skillsData.js')),
        import(at('src/data/servicesData.js')),
        import(at('src/data/blogsData.js')),
        import(at('src/data/siteStatus.js')),
        readFile(new URL('lib/chat/knowledge-base.json', root), 'utf8').then(JSON.parse),
        import(at('src/data/portfolioStudySlug.ts')),
        import(at('src/data/portfolioStudy.ts')),
    ])
    const projectsSource = await readFile(new URL('src/lib/projects.js', root), 'utf8')
    const [{ homeSkillGroups }, { projectSummary }] = await Promise.all([import(at('src/lib/skillUsage.js')), import(at('src/lib/projects.js'))])
    const { STATIC_COMMANDS } = await import(at('src/data/commandRegistry.js'))
    return {
        projects: projectsData,
        study: { slug: STUDY_SLUG, pieces: studyPieces() },
        journey: journeyData,
        skillGroups,
        // Skills a project uses, so an answer can link to those projects (D-237).
        linkedSkills: homeSkillGroups().flatMap((g) => g.skills).filter((s) => s.count > 0).map((s) => s.name),
        projectLines: Object.fromEntries(projectsData.map((p) => [p.slug, projectSummary(p)])),
        services: servicesData,
        blogs: blogs.getPublicBlogs(),
        siteStatus,
        kb,
        caseStudySlugs: parseCaseStudySlugs(projectsSource),
        profiles: profilesFrom(STATIC_COMMANDS),
    }
}
