// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { STATIC_HEADS } from '../lib/pageHeads'
import { emailHref, siteStatus } from '../data/siteStatus'
import { FOCUS, NOW, OPEN_TO, STEPS } from '../data/aboutData'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import CopyButton from '../components/controls/CopyButton'
import TextLink from '../components/controls/TextLink'
import DocumentList from '../components/about/DocumentList'
import type { AboutDocument } from '../components/about/DocumentList'

type NowItem = { label: string; title: string; org: string; meta: string; status: string; certificate?: string; certificateLabel?: string; documents?: AboutDocument[] }

const SEO = staticSeo('/about')
const PRACTICE = [
    { label: 'GitHub', handle: 'ggauravky', href: siteStatus.links.github },
    { label: 'LeetCode', handle: 'gauravky', href: 'https://leetcode.com/u/gauravky/' },
]
const openTo = OPEN_TO.map((item: string) => item.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')

export default function About() {
    useSEO({ ...SEO })

    return (
        <ReadingPage
            head={STATIC_HEADS['/about']}
            actions={(
                <>
                    <Button kind="solid" href={siteStatus.resumeUrl} external>Resume</Button>
                    <TextLink href="/journey">The full journey</TextLink>
                </>
            )}
        >
            <Section id="now" label="Now">
                <ul className="rd-rows ds-inset">
                    {(NOW as NowItem[]).map((item) => (
                        <li key={item.label} className="rd-row">
                            <p className="rd-label">{item.label}</p>
                            <div>
                                <h3 className="rd-title">{item.title}</h3>
                                <p className="rd-note">{item.org}</p>
                                <p className="rd-note">{item.meta}</p>
                                <p className="rd-label">
                                    <span className={item.status === 'In progress' ? 'rd-now' : undefined}>{item.status}</span>
                                </p>
                                {item.certificate ? (
                                    <p className="rd-note">
                                        <TextLink href={item.certificate} external>{item.certificateLabel ?? 'Certificate'}<span className="sr-only">: {item.title}</span></TextLink>
                                    </p>
                                ) : null}
                                <DocumentList documents={item.documents} label={`${item.org} documents`} />
                            </div>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="build" label="What I build">
                <ul className="rd-rows ds-inset">
                    {FOCUS.map((area: { label: string; items: string[] }) => (
                        <li key={area.label} className="rd-row">
                            <h3 className="rd-label">{area.label}</h3>
                            <ul className="rd-list">{area.items.map((item) => <li key={item}>{item}</li>)}</ul>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="method" label="How I work">
                <ol className="rd-rows ds-inset">
                    {STEPS.map(([verb, detail]: string[], i: number) => (
                        <li key={verb} className="rd-row">
                            <span className="rd-label" aria-hidden="true">{i + 1}</span>
                            <span className="rd-note"><strong className="rd-title">{verb}</strong> {detail}</span>
                        </li>
                    ))}
                </ol>
            </Section>

            <Section id="practice" label="Practice">
                <ul className="rd-rows ds-inset">
                    {PRACTICE.map((profile) => (
                        <li key={profile.label} className="rd-row">
                            <p className="rd-label">{profile.label}</p>
                            <p translate="no"><TextLink href={profile.href} external>{profile.handle}</TextLink></p>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="contact" label="Work together">
                <div className="ds-inset">
                    <p className="rd-text">Open to software engineering and AI/ML work: {openTo}.</p>
                    <div className="rd-actions">
                        <Button kind="solid" href={emailHref()}>Email me</Button>
                        <CopyButton value={siteStatus.email} label={siteStatus.email} />
                        <TextLink href={siteStatus.resumeUrl} external>Resume</TextLink>
                    </div>
                </div>
            </Section>
        </ReadingPage>
    )
}
