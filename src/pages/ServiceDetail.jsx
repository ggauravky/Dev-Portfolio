// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Service page (P5): /frontend-development and friends. An old /services/:slug
// address goes to the same page (vercel.json does it with a 308).
// Header from src/lib/pageHeads.js (painted before JS for the service paths),
// then Scope as hairline rows, Pricing with the data's FAQ in native
// <details>, and Book. Booking goes to /booknow, where the backend sets the
// amount; sign-in is triggered there (D-002).

import { useMemo } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import PropTypes from 'prop-types'
import useSEO from '../hooks/useSEO'
import { NOT_FOUND_SEO, serviceSeo } from '../lib/seo'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import TextLink from '../components/controls/TextLink'
import EmailAction from '../components/controls/EmailAction'
import { projectsData } from '../data/projectsData'
import { PRICE_RULE, getServiceBySlug } from '../data/servicesData'
import { serviceHead } from '../lib/pageHeads'
import { RANKED_PROJECTS } from '../lib/projects'
import { serviceProjects } from '../lib/related'
import { displayRanges } from '../lib/format'
import './Services.css'

function ScopeRow({ label, items }) {
    if (!items?.length) return null
    return (
        <li className="rd-row">
            <h3 className="rd-label">{label}</h3>
            <ul className="sv-scope rd-note">
                {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
        </li>
    )
}

ScopeRow.propTypes = {
    label: PropTypes.string.isRequired,
    items: PropTypes.arrayOf(PropTypes.string),
}

function ServiceDetail({ forcedSlug = '' }) {
    const params = useParams()
    const slug = forcedSlug || params.slug || ''
    const service = getServiceBySlug(slug)

    const seo = useMemo(() => (service ? serviceSeo(service) : NOT_FOUND_SEO), [service])
    useSEO(seo)

    if (!service || !forcedSlug) {
        return <Navigate to={service?.path || '/services'} replace />
    }

    const example = projectsData.find((project) => project.slug === service.exampleSlug)
    const more = serviceProjects(service.path, RANKED_PROJECTS, service.exampleSlug)
    const book = `/booknow?service=${service.slug}`

    return (
        <ReadingPage
            head={serviceHead(service)}
            back={{ href: '/services', label: 'Services' }}
            actions={(
                <>
                    <Button href={book} kind="solid">Book this service</Button>
                    <EmailAction label="Email a question first" subject={`Question about ${service.title}`} />
                </>
            )}
        >
            {service.outcomePromise ? <p className="sv-promise ds-inset">{service.outcomePromise}</p> : null}

            <Section id="scope" label="Scope">
                <ul className="rd-rows ds-inset">
                    <ScopeRow label="For" items={service.whoThisIsFor || service.bestFor} />
                    <ScopeRow label="You get" items={service.exactDeliverables || service.deliverables} />
                    <ScopeRow label="Features" items={service.features} />
                    <ScopeRow label="You provide" items={service.youProvide} />
                    <ScopeRow label="Results" items={service.expectedResults} />
                    <ScopeRow label="Delivery" items={[displayRanges(service.deliveryWindow || service.timeline), service.supportLevel].filter(Boolean)} />
                </ul>
            </Section>

            <Section id="pricing" label="Pricing">
                <div className="ds-inset">
                    <p className="sv-amount">{service.priceLabel}</p>
                    <p className="sv-amount__note">{PRICE_RULE} Payment is by Razorpay. The server sets the price and verifies the payment before the booking is confirmed.</p>
                    {service.pricingFaq?.length ? (
                        <div className="sv-faq">
                            {service.pricingFaq.map((item) => (
                                <details key={item.question}>
                                    <summary>
                                        {item.question}
                                        <span className="sv-faq__sign" aria-hidden="true" />
                                    </summary>
                                    <p>{item.answer}</p>
                                </details>
                            ))}
                        </div>
                    ) : null}
                </div>
            </Section>

            <Section id="book" label="Book">
                <div className="ds-inset">
                    {service.proofArtifact ? <p className="rd-text">{service.proofArtifact.summary}</p> : null}
                    <div className="rd-actions">
                        <Button href={book}>Book this service</Button>
                        {service.proofArtifact ? (
                            <TextLink href={service.proofArtifact.url} external>{service.proofArtifact.label}</TextLink>
                        ) : null}
                        {example ? <TextLink href={`/projects/${example.slug}`}>Example: {example.title}</TextLink> : null}
                        {more.map((project) => <TextLink key={project.slug} href={`/projects/${project.slug}`}>{project.title}</TextLink>)}
                        <TextLink href="/projects">All projects</TextLink>
                    </div>
                </div>
            </Section>
        </ReadingPage>
    )
}

ServiceDetail.propTypes = {
    forcedSlug: PropTypes.string,
}

export default ServiceDetail
