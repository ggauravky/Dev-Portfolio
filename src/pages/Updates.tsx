// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { updatesHead } from '../lib/pageHeads'
import { updates } from '../data/updatesData'
import ReadingPage from '../components/layout/ReadingPage'
import Reveal from '../components/layout/Reveal'
import './Updates.css'

type Release = {
    version: string
    date: string
    title: string
    headline?: string
    type?: string
    status?: string
    description: string
    sections: { title: string; items: string[] }[]
}

const SEO = staticSeo('/updates')
const HEAD = updatesHead(updates)
const NEWEST_FIRST = [...(updates as Release[])].reverse()
const releaseId = (version: string) => `release-${version.replace(/\./g, '-')}`

export default function Updates() {
    useSEO({ ...SEO })

    return (
        <ReadingPage head={HEAD}>
            {NEWEST_FIRST.map((release, i) => {
                const id = releaseId(release.version)
                return (
                    <Reveal as="section" key={release.version} className="up-release">
                        <header id={id} className="ds-inset">
                            <p className="up-facts">
                                <span>{release.version}</span>
                                <time>{release.date}</time>
                                {release.type ? <span>{release.type}</span> : null}
                                {release.status ? <span>{release.status}</span> : null}
                                {i === 0 ? <span className="rd-now">Latest</span> : null}
                            </p>
                            <h2>{release.headline || release.title}</h2>
                            <p className="rd-text">{release.description}</p>
                        </header>
                        <ul className="rd-rows ds-inset">
                            {release.sections.map((section) => (
                                <li key={section.title} className="rd-row">
                                    <h3 className="rd-label">{section.title}</h3>
                                    <ul className="rd-list">{section.items.map((item) => <li key={item}>{item}</li>)}</ul>
                                </li>
                            ))}
                        </ul>
                    </Reveal>
                )
            })}
        </ReadingPage>
    )
}
