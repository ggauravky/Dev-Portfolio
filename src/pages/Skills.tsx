// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { skillsHead } from '../lib/pageHeads'
import { emailHref } from '../data/siteStatus'
import { skillGroups } from '../data/skillsData'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import TextLink from '../components/controls/TextLink'

type SkillGroup = { id: string; title: string; categories: { title: string; skills: string[] }[] }

const SEO = staticSeo('/skills')
const HEAD = skillsHead(skillGroups)

// Every skill is on the page, so the browser's own search finds it.
export default function Skills() {
    useSEO({ ...SEO })

    return (
        <ReadingPage head={HEAD}>
            {(skillGroups as SkillGroup[]).map((group) => (
                <Section key={group.id} id={group.id} label={group.title}>
                    <ul className="rd-rows ds-inset">
                        {group.categories.map((category) => (
                            <li key={category.title} className="rd-row">
                                <h3 className="rd-label">{category.title}</h3>
                                <ul className="rd-chips">
                                    {category.skills.map((skill) => <li key={skill} className="rd-chip">{skill}</li>)}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </Section>
            ))}

            <Section id="in-use" label="In use">
                <div className="ds-inset">
                    <p className="rd-text">Every project lists the stack it was built with.</p>
                    <div className="rd-actions">
                        <Button kind="solid" href="/projects">Projects</Button>
                        <TextLink href="/services">Services</TextLink>
                        <TextLink href={emailHref()}>Email me</TextLink>
                    </div>
                </div>
            </Section>
        </ReadingPage>
    )
}
