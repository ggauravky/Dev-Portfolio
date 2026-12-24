// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The parts of /projects/dev-portfolio that other projects don't have (D-243).
// The text and the diagrams are data in data/portfolioStudy.ts.

import type { ReactNode } from 'react'
import { BookOpen, Boxes, CreditCard, FolderOpen, MessageCircle } from 'lucide-react'
import { build, chapters, nextUp, parts, tested, why } from '../../../data/portfolioStudy'
import type { Part } from '../../../data/portfolioStudy'
import Anchor from '../../controls/Anchor'
import Disclosure from '../../controls/Disclosure'
import Reveal from '../../layout/Reveal'
import SectionHeader from '../../layout/SectionHeader'
import ProjectDiagram from '../ProjectDiagram'
import './study.css'

const ICONS: Record<Part['id'], typeof Boxes> = {
    chat: MessageCircle, booking: CreditCard, projects: FolderOpen, blog: BookOpen, system: Boxes,
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section className="pd-chapter" aria-labelledby={id}>
            <Reveal>
                <SectionHeader id={id} label={title} />
                <div className="pd-chapter__body ds-inset">{children}</div>
            </Reveal>
        </section>
    )
}

function Story() {
    return (
        <>
            <Section id="why" title="Why I built it">
                <p>{why.join(' ')}</p>
                <ul className="st-parts">
                    {parts.map(({ id, title, text, href }) => {
                        const Icon = ICONS[id]
                        return (
                            <li key={id}>
                                <Anchor href={href}>
                                    <Icon aria-hidden="true" strokeWidth={1.5} />
                                    <strong>{title}</strong>
                                    <span>{text}</span>
                                </Anchor>
                            </li>
                        )
                    })}
                </ul>
            </Section>

            {chapters.map(({ id, title, diagram, caption, shows, points }) => (
                <Section key={id} id={id} title={title}>
                    <div className="st-drawing"><ProjectDiagram title={title} diagram={diagram} caption={caption} /></div>
                    <p>{shows}</p>
                    <ul className="pd-dashes">{points.map((point) => <li key={point}>{point}</li>)}</ul>
                </Section>
            ))}

            <Section id={tested.id} title={tested.title}>
                <dl className="st-tested">
                    {tested.numbers.map(({ count, label }) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
                </dl>
                <p className="st-tested__note">{tested.note}</p>
            </Section>
        </>
    )
}

function Details() {
    return (
        <section className="pd-chapter" aria-label="More technical details">
            <Disclosure id="details" className="st-details ds-inset" summary="More technical details">
                <h3>{build.title}</h3>
                <p>{build.intro}</p>
                <ol className="pd-steps">{build.steps.map(({ id, name, text }) => <li key={id}><span><strong>{name}.</strong> {text}</span></li>)}</ol>
                <h3>What I’d improve next</h3>
                <dl className="pd-points">{nextUp.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
            </Disclosure>
        </section>
    )
}

export default function PortfolioStudy({ part = 'story' }: { part?: 'story' | 'details' }) {
    return part === 'details' ? <Details /> : <Story />
}
