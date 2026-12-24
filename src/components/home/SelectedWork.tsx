// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import ProjectRow from '../projects/ProjectRow'
import home from 'virtual:home-data'

export default function SelectedWork() {
    return (
        <section className="hm-section" aria-labelledby="work">
            <Reveal>
                <SectionHeader id="work" label="Selected work" link={{ label: `All ${home.projectCount} projects`, href: '/projects' }} />
            </Reveal>
            <ul className="hm-rows">
                {home.selected.map((project, i) => (
                    <Reveal as="li" key={project.slug} order={i + 1}>
                        <ProjectRow project={project} summary={project.description} />
                    </Reveal>
                ))}
            </ul>
        </section>
    )
}
