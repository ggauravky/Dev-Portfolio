// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Which projects use a skill. Read from each project's own tool list, never typed by hand.
import { projectsData } from '../data/projectsData.js'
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

/** The projects that use a skill, in the order of projectsData. */
export function projectsUsing(skill) {
    const names = TOOL_NAMES[skill] || [skill]
    return projectsData.filter((project) => project.techStack.some((tool) => names.includes(tool)))
}

const MAIN_GROUPS = 5

/** The groups Home shows: the first five of skillsData, each skill with its projects. */
export const homeSkillGroups = () => skillGroups
    .flatMap((group) => group.categories)
    .slice(0, MAIN_GROUPS)
    .map(({ title, skills }) => ({
        title,
        skills: skills.map((name) => ({ name, projects: projectsUsing(name).map(({ slug, title: project }) => ({ slug, title: project })) })),
    }))
