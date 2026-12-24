// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The projects behind one skill. Its own chunk with its own data, fetched the
// first time a visitor reaches for a skill, so Home never waits for it.
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import data from 'virtual:skill-projects'
import { skillProjectsHref } from '../../lib/skillLink'

const EDGE = 16
const GAP = 8

type Place = { left: number; side: 'top' | 'bottom'; maxHeight: number }

/** Under the skill, or above it when there is more room, and never past the sides of the screen. */
function placeFor(anchor: DOMRect, width: number, height: number, top: number): Place {
    const below = window.innerHeight - anchor.bottom - GAP - EDGE
    const above = anchor.top - top - GAP - EDGE
    const side = height <= below || below >= above ? 'bottom' : 'top'
    const screen = document.documentElement.clientWidth
    const x = Math.max(EDGE, Math.min(anchor.left, screen - EDGE - width))
    return { left: x - anchor.left, side, maxHeight: Math.max(160, side === 'bottom' ? below : above) }
}

export default function SkillCard({ id, name, count }: { id: string; name: string; count: number }) {
    const ref = useRef<HTMLDivElement>(null)
    const [place, setPlace] = useState<Place | null>(null)

    useLayoutEffect(() => {
        const measure = () => {
            const card = ref.current
            const anchor = card?.parentElement
            if (!card || !anchor) return
            const header = document.getElementById('site-header')?.getBoundingClientRect().bottom ?? 0
            setPlace(placeFor(anchor.getBoundingClientRect(), card.offsetWidth, card.scrollHeight, Math.max(0, header)))
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    const slugs = data.skills[name] ?? []
    const uses = `${count} ${count === 1 ? 'project' : 'projects'}`
    return (
        <div
            ref={ref}
            id={id}
            role="group"
            aria-label={`Projects that use ${name}`}
            className="hm-card"
            data-side={place?.side ?? 'bottom'}
            style={place ? { left: place.left, '--card-room': `${place.maxHeight}px` } as React.CSSProperties : { visibility: 'hidden' }}
        >
            <div className="hm-card__box">
                <p className="hm-card__head"><strong>{name}</strong> <span>{uses}</span></p>
                <ul>
                    {slugs.map((slug) => {
                        const { title, line, image } = data.projects[slug]
                        return (
                            <li key={slug}>
                                <Link to={`/projects/${slug}`} className="hm-card__row">
                                    <span className="hm-card__shot">
                                        {image ? <img src={image} alt="" width="96" height="60" decoding="async" /> : 'No screenshot'}
                                    </span>
                                    <span><b>{title}</b><span>{line}</span></span>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
                {count > slugs.length ? (
                    <Link to={skillProjectsHref(name)} className="hm-card__all">
                        View all {uses}<ArrowRight aria-hidden="true" />
                    </Link>
                ) : null}
            </div>
        </div>
    )
}
