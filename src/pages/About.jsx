// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// About (P5). A short essay page on the shared margin-rail grid: the static
// header (painted before JS, src/lib/pageHeads.js), then Now, What I build,
// How I work, Practice and Contact as hairline lists.
// Motion moments: (1) line-masked section headings. Buttons keep their kit hover.

import PropTypes from 'prop-types'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import PageHead from '../components/page/PageHead'
import { STATIC_HEADS } from '../lib/pageHeads'
import PageSection from '../components/page/PageSection'
import { Button, TextLink } from '../components/ui'
import { siteStatus, isAvailable } from '../data/siteStatus'
import { FOCUS, NOW, OPEN_TO, STEPS } from '../data/aboutData'
import DocumentList from '../components/about/DocumentList'
// Page-only CSS ships with this chunk, not the global stylesheet (D-128).
import aboutCss from './About.css?inline'
import injectStyle from '../lib/injectStyle'

injectStyle('about-css', aboutCss)

const SEO = staticSeo('/about')

const PRACTICE = [
    { label: 'GitHub', handle: 'ggauravky', href: siteStatus.links.github },
    { label: 'LeetCode', handle: 'gauravky', href: 'https://leetcode.com/u/gauravky/' },
]

function NowRow({ item }) {
    return (
        <li className="pg-row">
            <p className="pg-row__label">{item.label}</p>
            <div className="pg-row__body">
                <h3 className="pg-row__title">{item.title}</h3>
                <p className="pg-row__meta">{item.org} · {item.meta}</p>
                <p className="about-status">
                    {item.current ? (
                        <span className="pg-now"><span className="pg-dot" aria-hidden="true" />{item.status}</span>
                    ) : <span>{item.status}</span>}
                    {item.certificate ? (
                        <TextLink href={item.certificate} external tone="muted" className="about-cert">
                            Certificate<span className="sr-only">: {item.title}</span>
                        </TextLink>
                    ) : null}
                </p>
                <DocumentList documents={item.documents} label={`${item.org} documents`} />
            </div>
        </li>
    )
}

NowRow.propTypes = {
    item: PropTypes.shape({
        label: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        org: PropTypes.string.isRequired,
        meta: PropTypes.string.isRequired,
        status: PropTypes.string.isRequired,
        current: PropTypes.bool,
        certificate: PropTypes.string,
        documents: PropTypes.array,
    }).isRequired,
}

function About() {
    useSEO({
        ...SEO,
    })

    return (
        <main className="pg about">
            <PageHead head={STATIC_HEADS['/about']}>
                {siteStatus.availability ? (
                    <p className="about-now pg-now">
                        {isAvailable() ? <span className="pg-dot" aria-hidden="true" /> : null}
                        <span>{siteStatus.availability.label}</span>
                    </p>
                ) : null}
                <div className="pg-actions">
                    <Button href={siteStatus.resumeUrl} external arrow="external">Resume</Button>
                    <TextLink to="/journey">The full journey</TextLink>
                </div>
            </PageHead>

            <PageSection id="now" index={1} title="Now">
                <ul className="pg-rows">
                    {NOW.map((item) => <NowRow key={item.label} item={item} />)}
                </ul>
            </PageSection>

            <PageSection id="build" index={2} title="What I build">
                <div className="about-focus">
                    {FOCUS.map((area) => (
                        <div key={area.label}>
                            <h3 className="pg-row__label">{area.label}</h3>
                            <ul className="about-focus__list">
                                {area.items.map((item) => <li key={item}>{item}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            </PageSection>

            <PageSection id="method" index={3} title="How I work">
                <ol className="pg-rows about-steps">
                    {STEPS.map(([verb, detail], i) => (
                        <li key={verb} className="about-step">
                            <span className="pg-row__label" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                            <span><strong className="about-step__verb">{verb}</strong> {detail}</span>
                        </li>
                    ))}
                </ol>
            </PageSection>

            <PageSection id="practice" index={4} title="Practice">
                <ul className="pg-rows">
                    {PRACTICE.map((p) => (
                        <li key={p.label} className="pg-row">
                            <p className="pg-row__label">{p.label}</p>
                            <p className="pg-row__body">
                                <TextLink href={p.href} external translate="no">{p.handle}</TextLink>
                            </p>
                        </li>
                    ))}
                </ul>
            </PageSection>

            <PageSection id="contact" index={5} title="Work together">
                <p className="about-close">Open to software engineering and AI/ML work: {OPEN_TO.map((o) => o.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
                <div className="pg-actions">
                    <Button to="/contact" arrow>Contact</Button>
                    <TextLink href={siteStatus.resumeUrl} external>Resume</TextLink>
                </div>
            </PageSection>
        </main>
    )
}

export default About
