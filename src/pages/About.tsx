// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { ABOUT_PHOTO, STATIC_HEADS } from '../lib/pageHeads'
import { siteStatus } from '../data/siteStatus'
import { BUILDS, EDUCATION, METHOD, NOW } from '../data/aboutData'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Reveal from '../components/layout/Reveal'
import Button from '../components/controls/Button'
import EmailAction from '../components/controls/EmailAction'
import TextLink from '../components/controls/TextLink'
import DocumentLink from '../components/documents/DocumentLink'
import './About.css'

type Link = { label: string; href: string; external?: boolean; document?: string }
type NowRow = { label: string; text: string; links?: Link[] }
type Study = { years: string; title: string; org: string; note: string; status: string; link?: Link }

const SEO = staticSeo('/about')
const PROFILES = [
    ['GitHub', siteStatus.links.github], ['LinkedIn', siteStatus.links.linkedin], ['X', siteStatus.links.x],
    ['LeetCode', siteStatus.links.leetcode], ['CodeChef', siteStatus.links.codechef], ['Kaggle', siteStatus.links.kaggle],
]

const Links = ({ links }: { links: Link[] }) => (
    <p className="ab-links">{links.map((link) => (link.document
        ? <DocumentLink key={link.href} src={link.href} title={link.document} className="ds-text-link">{link.label}</DocumentLink>
        : <TextLink key={link.href} href={link.href} external={link.external}>{link.label}</TextLink>))}</p>
)

export default function About() {
    useSEO({ ...SEO })

    return (
        <ReadingPage
            head={STATIC_HEADS['/about']}
            photo={ABOUT_PHOTO}
            actions={<Button kind="solid" href={siteStatus.resumeUrl} external>Resume</Button>}
        >
            <Reveal>
                <Section id="now" label="Now">
                    <ul className="rd-rows ds-inset">
                        {(NOW as NowRow[]).map((row) => (
                            <li key={row.label} className="rd-row">
                                <p className="rd-label">{row.label}</p>
                                <div>
                                    <p className="ab-text">{row.text}</p>
                                    {row.links ? <Links links={row.links} /> : null}
                                </div>
                            </li>
                        ))}
                    </ul>
                </Section>
            </Reveal>

            <Reveal>
                <Section id="build" label="What I build">
                    <ul className="rd-rows ds-inset">
                        {BUILDS.map((build) => (
                            <li key={build.slug} className="rd-row">
                                <p className="rd-label">{build.kind}</p>
                                <div>
                                    <h3 className="rd-title"><TextLink href={`/projects/${build.slug}`}>{build.title}</TextLink></h3>
                                    <p className="ab-text ab-text--under">{build.text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="ds-inset"><Links links={[{ label: 'All projects', href: '/projects' }, { label: 'Skills and tools', href: '/#skills' }]} /></div>
                </Section>
            </Reveal>

            <Reveal>
                <Section id="method" label="How I work">
                    <ul className="rd-rows ds-inset">
                        {METHOD.map(([title, text]) => (
                            <li key={title} className="rd-row">
                                <h3 className="rd-title">{title}</h3>
                                <p className="ab-text">{text}</p>
                            </li>
                        ))}
                    </ul>
                </Section>
            </Reveal>

            <Reveal>
                <Section id="education" label="Education">
                    <ul className="rd-rows ds-inset">
                        {(EDUCATION as Study[]).map((study) => (
                            <li key={study.title} className="rd-row">
                                <p className="rd-label">{study.years}</p>
                                <div>
                                    <h3 className="rd-title">{study.title}</h3>
                                    <p className="ab-text">{study.org}</p>
                                    <p className="rd-label"><span className="rd-now">{study.status}</span>, {study.note}</p>
                                    {study.link ? <Links links={[study.link]} /> : null}
                                </div>
                            </li>
                        ))}
                    </ul>
                </Section>
            </Reveal>

            {/* /contact redirects to this id. */}
            <Section id="contact" label="Contact">
                <div className="ds-inset">
                    <p className="rd-text">For a role, a project or a question, send me an email.</p>
                    <div className="rd-actions">
                        <EmailAction variant="button" solid label="Ask a question" />
                        <Button href={siteStatus.resumeUrl} external>Resume</Button>
                    </div>
                    <ul className="ab-profiles" aria-label="Profiles">
                        {PROFILES.map(([label, href]) => <li key={label}><TextLink href={href} external>{label}</TextLink></li>)}
                    </ul>
                </div>
            </Section>
        </ReadingPage>
    )
}
