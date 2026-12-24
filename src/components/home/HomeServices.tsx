// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import Button from '../controls/Button'
import Disclosure from '../controls/Disclosure'
import TextLink from '../controls/TextLink'
import home from 'virtual:home-data'
import { PRICE_RULE, servicesData } from '../../data/servicesData'
import EmailAction from '../controls/EmailAction'
import { displayRanges, formatAmount } from '../../lib/format'
import ServicesFold from './ServicesFold'

type Service = (typeof servicesData)[number]

const answer = (service: Service, question: string) =>
    service.pricingFaq.find((item) => item.question === question)?.answer

/** "Reusable components" → "reusable components"; "API endpoints" stays. */
const lower = (text: string) => (/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text)
const includes = (service: Service) => `Includes ${service.exactDeliverables.map(lower).join(', ')}.`

function ServiceRow({ service }: { service: Service }) {
    const example = home.exampleTitles[service.exampleSlug]
    const facts: [string, string | string[] | undefined][] = [
        ['Delivery', displayRanges(service.deliveryWindow)],
        ['You provide', service.youProvide],
        ['Not included', answer(service, 'What is not included?')],
        ['Revisions', displayRanges(answer(service, 'Revisions?'))],
        ['Refunds', answer(service, 'Refund or reschedule?')],
    ]
    return (
        <div className="hm-service ds-inset">
            {/* A native control: it opens by mouse, touch and keyboard, even without the script. */}
            <Disclosure summary={(
                <>
                    <span className="hm-service__sign" aria-hidden="true" />
                    <h3>{service.title}</h3>
                    <span className="hm-service__price">{service.priceLabel}</span>
                    <span className="hm-service__text">
                        <span>{service.expectedResults[0]}.</span>
                        <span>{includes(service)}</span>
                    </span>
                </>
            )}>
                <div className="hm-service__more">
                    <dl>
                        {facts.map(([term, value]) => (value ? (
                            <div key={term}>
                                <dt>{term}</dt>
                                {[value].flat().map((line) => <dd key={line}>{line}</dd>)}
                            </div>
                        ) : null))}
                        {example ? (
                            <div>
                                <dt>Example</dt>
                                <dd><TextLink href={`/projects/${service.exampleSlug}`}>{example}</TextLink></dd>
                            </div>
                        ) : null}
                    </dl>
                    <p className="hm-service__links">
                        <TextLink href={service.path}>Full details<span className="sr-only"> of {service.title}</span></TextLink>
                        <EmailAction label="Ask first" detail={`about ${service.title}, by email`} subject={`Question about ${service.title}`} />
                    </p>
                </div>
            </Disclosure>
            <Button href={`/booknow?service=${service.slug}`}>Book<span className="sr-only"> {service.title}</span></Button>
        </div>
    )
}

const [first, ...others] = servicesData
const lowest = formatAmount(Math.min(...servicesData.map((service) => service.amount)))
/** "Backend Development" → "Backend"; "AI / Data Science Guidance" → "AI / Data Science". */
const shortName = (service: Service) => service.title.replace(/ (Development|Guidance)$/, '')

export default function HomeServices() {
    return (
        <section className="hm-section hm-services" aria-labelledby="services">
            <Reveal>
                <SectionHeader id="services" label="Services" link={{ label: 'How booking works', href: '/services#booking' }} />
            </Reveal>
            <ul className="hm-rows">
                <Reveal as="li" order={1}><ServiceRow service={first} /></Reveal>
            </ul>
            <Reveal order={2}>
                <ServicesFold label={`See all ${servicesData.length} services, from ₹${lowest}`} names={others.map(shortName).join(', ')}>
                    {others.map((service) => <li key={service.slug}><ServiceRow service={service} /></li>)}
                </ServicesFold>
            </Reveal>
            <p className="hm-note ds-inset">{PRICE_RULE} Payment is by Razorpay. You sign in with Google before paying.</p>
        </section>
    )
}
