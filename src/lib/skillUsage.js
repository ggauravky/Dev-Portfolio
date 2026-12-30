// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Which projects use a skill. Read from each project's own tool list; only what a
// tool list cannot say is in ALSO_IN.
import { RANKED_PROJECTS } from './projects.js'
import { skillGroups } from '../data/skillsData.js'

// Skills whose name differs from the tool name in projectsData.
const TOOL_NAMES = {
    'React.js': ['React'],
    'HTML5 & CSS3': ['HTML5', 'CSS3'],
    'Express.js': ['Express', 'Express.js'],
    'JWT & OAuth': ['JWT', 'Clerk'],
    'Socket.io': ['Socket.IO', 'Socket.io'],
    'LLM Integration': ['Google Gemini API', 'Google Gemini', 'Groq', 'Ollama', 'LangChain'],
    'Gemini API': ['Google Gemini API', 'Google Gemini'],
    Whisper: ['OpenAI Whisper'],
    'Payment Integration': ['Razorpay'],
    SQL: ['MySQL', 'PostgreSQL', 'SQLite'],
    'Scikit-learn': ['Scikit-Learn'],
}

// Methods and hosts are not in the tool lists. Each is proven by the project's
// own text, its live address or, for this site, its own code.
const RETRIEVAL = ['insightaudio', 'rag-ai-teaching-assistant', 'dev-portfolio']
export const ALSO_IN = {
    RAG: RETRIEVAL,
    'Vector Embeddings': RETRIEVAL,
    'Prompt Engineering': RETRIEVAL,
    'JWT & OAuth': ['dev-portfolio'],
    'CI/CD': ['dev-portfolio'],
    'REST APIs': ['notes-app'],
    Vercel: ['truecert', 'buildmyteam', 'instax', 'kanoon-mate'],
    Render: ['real-time-chat-app', 'mern-product-store', 'smartmess', 'dev-portfolio-admin-panel', 'buildmyteam', 'truecert', 'mern-linkedin-clone', 'spotify-clone'],
}

/** The projects that use a skill, best first (the order of /projects). */
export function projectsUsing(skill) {
    const names = TOOL_NAMES[skill] || [skill]
    const also = ALSO_IN[skill] || []
    return RANKED_PROJECTS.filter((project) => also.includes(project.slug) || project.techStack.some((tool) => names.includes(tool)))
}

const ALL_SKILLS = skillGroups.flatMap(({ skills }) => skills)

/** The skill named in a link (/projects?skill=React.js), or null. */
export const findSkill = (name) => ALL_SKILLS.find((skill) => skill === name) ?? null

/** The groups as Home shows them: each skill with the number of projects that use it. */
export const homeSkillGroups = () => skillGroups.map(({ id, title, skills }) => ({
    id, title, skills: skills.map((name) => ({ name, count: projectsUsing(name).length })),
}))
