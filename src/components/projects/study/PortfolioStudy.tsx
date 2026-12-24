// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The case study of this website (/projects/dev-portfolio, D-241). Loaded only
// there (src/lib/routeChunks.js). All text comes from src/data/portfolioStudy.ts.

import type { ReactNode } from 'react'
import { booking, build, challenges, chat, choices, nextUp, system, why } from '../../../data/portfolioStudy'
import type { Flow } from '../../../data/portfolioStudy'
import Reveal from '../../layout/Reveal'
import SectionHeader from '../../layout/SectionHeader'
import FlowDiagram from './FlowDiagram'
import QuestionWalk from './QuestionWalk'
import SystemDiagram from './SystemDiagram'
import './study.css'

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
    return (
        <section className="pd-chapter" aria-labelledby={id}>
            <Reveal>
                <SectionHeader id={id} label={title} />
                <div className="pd-chapter__body ds-inset">
                    {intro ? <p>{intro}</p> : null}
                    {children}
                </div>
            </Reveal>
        </section>
    )
}

function AsText({ children }: { children: ReactNode }) {
    return (
        <details className="st-text">
            <summary>Read this as text</summary>
            {children}
        </details>
    )
}

const FlowSection = ({ flow }: { flow: Flow }) => (
    <Section id={flow.id} title={flow.title} intro={flow.intro}>
        <FlowDiagram steps={flow.steps} />
        <AsText><p>{flow.asText}</p></AsText>
    </Section>
)

const Points = ({ items }: { items: readonly { title: string; text: string }[] }) => (
    <dl className="pd-points">
        {items.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
    </dl>
)

export default function PortfolioStudy() {
    return (
        <>
            <Section id="why" title="Why I built it">
                {why.map((text) => <p key={text}>{text}</p>)}
            </Section>

            <Section id={system.id} title={system.title} intro={system.intro}>
                <SystemDiagram />
                <AsText>
                    <ul className="pd-dashes">
                        {system.paths.map(({ name, text }) => <li key={name}>{name}: {text}</li>)}
                        <li>{system.note}</li>
                    </ul>
                </AsText>
            </Section>

            <FlowSection flow={chat} />
            <Section id="follow" title="Follow a question" intro="Pick a question and watch the path it takes. This is a recorded walkthrough, so no AI is called.">
                <QuestionWalk />
            </Section>
            <FlowSection flow={booking} />
            <FlowSection flow={build} />

            <Section id="challenges" title="The hard parts"><Points items={challenges} /></Section>
            <Section id="choices" title="Why I chose this"><Points items={choices} /></Section>
            <Section id="next" title="What I’d improve next"><Points items={nextUp} /></Section>
        </>
    )
}
