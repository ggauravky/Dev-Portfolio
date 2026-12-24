// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Which projects use a skill. Read from each project's own tool list, never typed by hand.
import { RANKED_PROJECTS } from './projects.js'
import { skillGroups } from '../data/skillsData.js'

// Skills whose name differs from the tool name in projectsData.
const TOOL_NAMES = {
    'React.js': ['React'],
    'HTML5 & CSS3': ['HTML5', 'CSS3'],
    'Express.js': ['Express', 'Express.js'],
    'REST APIs': ['REST API'],
    Authentication: ['JWT', 'Clerk', 'Google OAuth 2.0'],
    SQL: ['MySQL', 'PostgreSQL', 'SQLite'],
    'Scikit-learn': ['Scikit-Learn'],
}

/** The projects that use a skill, best first (the order of /projects). */
export function projectsUsing(skill) {
    const names = TOOL_NAMES[skill] || [skill]
    return RANKED_PROJECTS.filter((project) => project.techStack.some((tool) => names.includes(tool)))
}

const ALL_SKILLS = skillGroups.flatMap(({ skills }) => skills)

/** The skill named in a link (/projects?skill=React.js), or null. */
export const findSkill = (name) => ALL_SKILLS.find((skill) => skill === name) ?? null

/** The groups as Home shows them: each skill with the number of projects that use it. */
export const homeSkillGroups = () => skillGroups.map(({ id, title, skills }) => ({
    id, title, skills: skills.map((name) => ({ name, count: projectsUsing(name).length })),
}))
