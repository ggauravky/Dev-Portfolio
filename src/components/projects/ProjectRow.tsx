// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import './project-row.css'

export type Project = {
    slug: string
    title: string
    description: string
    techStack: string[]
    categories: string[]
    /** Shown only once the owner has confirmed them (docs/redesign/11-project-facts.md). */
    year?: number
    short?: string
    language?: string
    accent?: string
}

const TOOLS_SHOWN = 4

/** `full`: the list on /projects, with every tool and a longer text. */
export default function ProjectRow({ project, summary, full = false }: { project: Project; summary: string; full?: boolean }) {
    const { slug, title, short, year, language, accent, techStack } = project
    return (
        <Link
            to={`/projects/${slug}`}
            className={`pr-row ds-inset${full ? ' pr-row--full' : ''}`}
            style={accent ? { '--accent-base': accent } as CSSProperties : undefined}
            aria-label={short ? `${title}: ${short}` : title}
        >
            <span className="pr-row__year">{year ? `’${String(year).slice(2)}` : null}</span>
            <span className="pr-row__head">
                <span className="pr-row__title">{title}</span>{' '}
                {short ? <span className="pr-row__short">{short}</span> : null}
            </span>
            <span className="pr-row__language">{language}<ArrowRight aria-hidden="true" /></span>
            <span className="pr-row__text">{summary}</span>
            <span className="pr-row__tools">
                {(full ? techStack : techStack.slice(0, TOOLS_SHOWN)).map((tool) => <span key={tool}>{tool}</span>)}
            </span>
        </Link>
    )
}
