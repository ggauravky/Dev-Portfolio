// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import Button from '../controls/Button'
import EmailAction from '../controls/EmailAction'
import TextLink from '../controls/TextLink'
import { OPEN_TO } from '../../data/aboutData'
import { journeyHref } from '../../lib/journeyLink'
import home from 'virtual:home-data'
import { isAvailable, siteStatus } from '../../data/siteStatus'

// The latest internship. The sentence goes away if the entry does.
const ROLE = home.latestRole

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const openTo = OPEN_TO.map(lower)
const OPEN_TO_TEXT = `${openTo.slice(0, -1).join(', ')} and ${openTo[openTo.length - 1]}`

export default function HomeHero() {
    return (
        <section className="hm-hero ds-inset" aria-labelledby="home-title">
            <div className="hm-hero__name">
                <span className="hm-avatar">
                    <img src="/images/profile-168.webp" alt="" width="56" height="56" />
                    {/* pathLength makes the dashes close exactly: 22 × (6 on + 4 off). */}
                    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
                        <rect x="0.5" y="0.5" width="63" height="63" rx="17.5" pathLength="220" />
                    </svg>
                </span>
                <h1 id="home-title">Gaurav Kumar Yadav</h1>
            </div>
            <p className="hm-hero__lead">Full-stack developer working with AI and machine learning.</p>
            <p className="hm-hero__text">
                BCA student at BBD University, Lucknow.
                {ROLE ? <> Most recently a <TextLink href={journeyHref(ROLE.id)}>full-stack intern at {ROLE.employer}</TextLink>.</> : null}
                {isAvailable() ? ` Open to ${OPEN_TO_TEXT}.` : null}
            </p>
            <div className="hm-hero__meta">
                <span>Lucknow, India</span>
                <EmailAction variant="compact" />
            </div>
            <div className="hm-hero__actions">
                <Button kind="solid" href={siteStatus.resumeUrl} external>Resume</Button>
                <Button href={siteStatus.links.github} external>GitHub</Button>
                <Button href={siteStatus.links.linkedin} external>LinkedIn</Button>
                <Button href={siteStatus.links.x} external>X</Button>
            </div>
        </section>
    )
}
