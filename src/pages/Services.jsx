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
import { staticSeo } from '../lib/seo'
import ReadingPage from '../components/layout/ReadingPage'
import Section from '../components/layout/Section'
import { Heart } from 'lucide-react'
import Button from '../components/controls/Button'
import EmailAction from '../components/controls/EmailAction'
import TextLink from '../components/controls/TextLink'
import { SERVICES_SUBJECT, SUPPORT_ACCENT, SUPPORT_NOTE, servicesHead } from '../lib/pageHeads'
import { PRICE_RULE, REFUND_RULE, servicesData } from '../data/servicesData'
import { siteStatus } from '../data/siteStatus'
import { displayRanges } from '../lib/format'
import './Services.css'

const SEO = staticSeo('/services')

const HEAD = servicesHead(servicesData, PRICE_RULE)
const BOOK_DEFAULT = '/booknow?service=fullstack-development'

const STEPS = [
    'Read the service page and confirm it fits.',
    'Book with your preferred schedule and sign in.',
    'Pay through Razorpay; the booking is confirmed once the server verifies the payment.',
]

const TRUST = [
    ['Price', `${PRICE_RULE} The server sets the price and verifies the captured payment before confirming a booking.`],
    ['Refunds', REFUND_RULE],
    ['Card data', 'Razorpay Checkout handles payment details; this site stores only the identifiers needed to verify the transaction.'],
    ['Your data', 'Booking details are used only for booking and delivery communication.'],
    ['Proof', 'Projects and GitHub repositories are public, so you can check the work before booking.'],
]

function Services() {
    useSEO({
        ...SEO,
        additionalJsonLd: {
            '@type': 'FAQPage',
            mainEntity: [
                {
                    '@type': 'Question',
                    name: 'What services does Gaurav Kumar Yadav offer?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Gaurav Kumar Yadav offers four services: Frontend Development, Backend Development, Full Stack Development, and AI & Data Science Guidance. Payments use server-verified Razorpay checkout.'
                    }
                },
                {
                    '@type': 'Question',
                    name: 'How can I book a session with Gaurav Kumar Yadav?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Visit https://ggauravky.vercel.app/booknow, select a service, sign in, and complete the server-verified Razorpay checkout.'
                    }
                },
                {
                    '@type': 'Question',
                    name: 'What do Gaurav Kumar Yadav services cost?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Frontend and Backend Development start at INR 1499, Full Stack Development starts at INR 3499, and AI & Data Science Guidance starts at INR 499. Any extra is agreed with the client before work starts. All prices are in Indian Rupees (INR).'
                    }
                },
                {
                    '@type': 'Question',
                    name: 'Where is Gaurav Kumar Yadav based?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Gaurav Kumar Yadav is based in Lucknow, Uttar Pradesh, India. He is a BCA student at BBD University (BBDU) and serves clients across India remotely.'
                    }
                },
                {
                    '@type': 'Question',
                    name: 'What technologies does Gaurav Kumar Yadav work with?',
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Gaurav Kumar Yadav specialises in Python, React, Node.js, Express.js, MongoDB (MERN stack), Machine Learning, and AI/ML projects. He is studying for a Minor in Artificial Intelligence through IIT Mandi x Masai School, expected to finish around September 2027.'
                    }
                }
            ]
        }
    })

    return (
        <ReadingPage
            head={HEAD}
            actions={(
                <>
                    <Button href={BOOK_DEFAULT} kind="solid">Book a service</Button>
                    <EmailAction variant="button" label="Ask a question" subject={SERVICES_SUBJECT} />
                    <div className="sv-support" style={{ '--accent-base': SUPPORT_ACCENT }}>
                        <Button href="/support" icon={Heart}>Support my work</Button>
                        <p>{SUPPORT_NOTE}</p>
                    </div>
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
                    {STEPS.map((step, i) => (
                        <li key={step} className="rd-row">
                            <span className="rd-label" aria-hidden="true">Step {i + 1}</span>
                            <span className="rd-note">{step}</span>
                        </li>
                    ))}
                </ol>
                <dl className="rd-rows ds-inset">
                    {TRUST.map(([term, text]) => (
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
