// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Which pages belong together: projects that share tools, the service each kind
// of project shows, and the notes on the same subject (D-234). Facts come from
// the data files; only the note pairs below are chosen by hand.

/** A note and the projects on the same subject. */
export const NOTE_PROJECTS = {
    'what-is-mcp': [
        { slug: 'rag-ai-teaching-assistant', title: 'RAG-Based AI Teaching Assistant' },
        { slug: 'insightaudio', title: 'InsightAudio' },
    ],
    'uber-system-design': [{ slug: 'real-time-chat-app', title: 'Real-Time Chat App' }],
}

const uses = (project, tool) => (project.techStack || []).includes(tool)
const SHOWS = {
    '/frontend-development': (project) => project.categories.includes('Frontend') || uses(project, 'React'),
    '/backend-development': (project) => uses(project, 'Node.js') || uses(project, 'Flask'),
    '/full-stack-development': (project) => project.categories.includes('Full Stack'),
    '/ai-data-science-guidance': (project) => project.categories.includes('AI/ML'),
}

/** The best-ranked projects that show this kind of work, besides `except`. */
export const serviceProjects = (path, ranked, except, limit = 3) => (
    ranked.filter((project) => project.slug !== except && SHOWS[path]?.(project)).slice(0, limit))

/** The one service a project is an example of, or undefined. */
export const projectService = (project, services) => {
    const path = project.categories.includes('AI/ML') ? '/ai-data-science-guidance'
        : project.categories.includes('Full Stack') ? '/full-stack-development'
            : project.categories.includes('Frontend') ? '/frontend-development' : ''
    return services.find((service) => service.path === path)
}

/** Projects sharing the most tools with this one; `ranked` settles ties. */
export const relatedProjects = (project, ranked, limit = 3) => ranked
    .filter((other) => other.slug !== project.slug)
    .map((other) => ({ other, shared: other.techStack?.filter((tool) => uses(project, tool)).length ?? 0 }))
    .filter(({ shared }) => shared > 1)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map(({ other }) => other)

/** The notes on the same subject as a project. */
export const projectNotes = (slug, posts) => posts.filter((post) => NOTE_PROJECTS[post.slug]?.some((project) => project.slug === slug))
