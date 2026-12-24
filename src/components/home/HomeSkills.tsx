// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Link } from 'react-router-dom'
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import home from 'virtual:home-data'

const GROUPS = home.skillGroups
const TIP_NAMES = 5

const usedIn = (titles: string[]) => `used in ${titles.length} ${titles.length === 1 ? 'project' : 'projects'}`

function Skill({ name, projects }: { name: string; projects: { slug: string; title: string }[] }) {
    if (projects.length === 0) return <li className="hm-chip">{name}</li>
    const titles = projects.map((project) => project.title)
    const more = titles.length - TIP_NAMES
    return (
        <li className="hm-skill">
            <Link to={`/projects/${projects[0].slug}`} className="hm-chip hm-chip--link" aria-label={`${name}, ${usedIn(titles)}: ${titles.join(', ')}`}>
                {name}<span className="hm-chip__count">{titles.length}</span>
            </Link>
            <span className="hm-tip" aria-hidden="true">
                {titles.slice(0, TIP_NAMES).join(', ')}{more > 0 ? ` and ${more} more` : ''}
            </span>
        </li>
    )
}

export default function HomeSkills() {
    return (
        <section className="hm-section" aria-labelledby="skills">
            <Reveal><SectionHeader id="skills" label="Skills" link={{ label: 'All skills', href: '/skills' }} /></Reveal>
            <Reveal as="dl" className="hm-skills ds-inset" order={1}>
                {GROUPS.map(({ title, skills }) => (
                    <div key={title}>
                        <dt>{title}</dt>
                        <dd><ul>{skills.map((skill) => <Skill key={skill.name} {...skill} />)}</ul></dd>
                    </div>
                ))}
            </Reveal>
        </section>
    )
}
