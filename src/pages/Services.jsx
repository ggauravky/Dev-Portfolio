// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Services (P5). A price list, not a card grid: one hairline row per service
// with its price in the label column. Display prices come from servicesData;
// the amount actually charged is always set by the backend
// (backend/data/servicePricing.json) when /booknow creates the order.

import useSEO from '../hooks/useSEO'
import { servicesListNode, staticSeo } from '../lib/seo'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import EmailAction from '../components/controls/EmailAction'
import TextLink from '../components/controls/TextLink'
import SupportWork from '../components/support/SupportWork'
import { SERVICES_SUBJECT, servicesHead } from '../lib/pageHeads'
import { PRICE_RULE, servicesData } from '../data/servicesData'
import { BOOKING_STEPS, BOOKING_TRUST, SIGN_IN_REQUIRED } from '../data/bookingHelp'
import { siteStatus } from '../data/siteStatus'
import { displayRanges } from '../lib/format'
import './Services.css'

const SEO = staticSeo('/services')
const SEO_LIST = servicesListNode(servicesData)

const HEAD = servicesHead(servicesData, PRICE_RULE)
const BOOK_DEFAULT = '/booknow?service=fullstack-development'

function Services() {
    useSEO({ ...SEO, additionalJsonLd: SEO_LIST })

    return (
        <ReadingPage
            head={HEAD}
            actions={(
                <>
                    <Button href={BOOK_DEFAULT} kind="solid">Book a service</Button>
                    <EmailAction variant="button" label="Ask a question" subject={SERVICES_SUBJECT} />
                    <SupportWork />
                    <p className="sv-signin">{SIGN_IN_REQUIRED}</p>
                </>
            )}
        >
            <Section id="list" label="Price list">
                <ul className="rd-rows ds-inset">
                    {servicesData.map((service) => (
                        <li key={service.slug} className="rd-row">
                            <p className="rd-label">{service.priceLabel}</p>
                            <div className="sv-body">
                                <h3 className="rd-title">{service.title}</h3>
                                <p className="rd-note">{service.summary}</p>
                                <ul className="rd-list rd-note">
                                    {service.features.map((f) => <li key={f}>{f}</li>)}
                                </ul>
                                <p className="rd-label">{displayRanges(service.timeline)}</p>
                                <p className="sv-links">
                                    <TextLink href={service.path}>Details<span className="sr-only">: {service.title}</span></TextLink>
                                    <TextLink href={`/booknow?service=${service.slug}`}>Book<span className="sr-only">: {service.title}</span></TextLink>
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="booking" label="How booking works">
                <ol className="rd-rows ds-inset">
                    {BOOKING_STEPS.map((step, i) => (
                        <li key={step} className="rd-row">
                            <span className="rd-label" aria-hidden="true">Step {i + 1}</span>
                            <span className="rd-note">{step}</span>
                        </li>
                    ))}
                </ol>
                <dl className="rd-rows ds-inset">
                    {BOOKING_TRUST.map(([term, text]) => (
                        <div key={term} className="rd-row">
                            <dt className="rd-label">{term}</dt>
                            <dd className="rd-note">{text}</dd>
                        </div>
                    ))}
                </dl>
            </Section>

            {/* The title says "look first", so the work leads and booking follows (V-5). */}
            <Section id="start" label="Check the work first">
                <div className="rd-actions ds-inset">
                    <Button href="/projects">View projects</Button>
                    <TextLink href={siteStatus.links.github} external>GitHub</TextLink>
                    <TextLink href={BOOK_DEFAULT}>Book a service</TextLink>
                </div>
            </Section>
        </ReadingPage>
    )
}

export default Services
