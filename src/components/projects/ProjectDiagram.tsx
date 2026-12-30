// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useId, useRef, useState } from 'react'
import type { FocusEvent, MouseEvent, PointerEvent } from 'react'
import { drawing, timeline } from '../../lib/diagram'
import type { Diagram } from '../../data/projectDiagrams'

const REDUCED = '(prefers-reduced-motion: reduce)'

/**
 * The system drawing of one project. A dot travels along its lines, one path at
 * a time, and each box it reaches brightens for a moment. The movement is a set
 * of browser animations with one length, so no script runs while it plays.
 */
function Drawing({ title, diagram, narrow = false, moving }: { title: string; diagram: Diagram; narrow?: boolean; moving: boolean }) {
    const arrow = useId()
    const svg = useRef<SVGSVGElement>(null)
    const [active, setActive] = useState<string | null>(null)
    const { nodes, key } = diagram
    const { edges, boxes, width, height, boxHeight } = drawing(diagram, narrow)
    const touches = (id: string) => edges.some(({ from, to }) => (from === active && to === id) || (to === active && from === id))
    const running = moving && active === null

    const animations = useRef<Animation[]>([])
    const runs = useRef(running)
    runs.current = running

    useEffect(() => {
        const el = svg.current
        const reduced = window.matchMedia(REDUCED)
        const stop = () => {
            animations.current.forEach((animation) => animation.cancel())
            animations.current = []
        }
        const start = () => {
            stop()
            if (!el || reduced.matches || !el.animate) return
            const { duration, dot, boxes } = timeline(diagram, narrow)
            const play = (target: Element | null, frames: Keyframe[]) => {
                const animation = target?.animate(frames, { duration, iterations: Infinity })
                if (!animation) return
                if (!runs.current) animation.pause()
                animations.current.push(animation)
            }
            play(el.querySelector('.pd-dot'), dot)
            for (const [id, frames] of Object.entries(boxes)) play(el.querySelector(`[data-box="${id}"] .pd-node__lit`), frames)
        }
        start()
        reduced.addEventListener('change', start)
        return () => {
            reduced.removeEventListener('change', start)
            stop()
        }
    }, [diagram, narrow])

    useEffect(() => {
        animations.current.forEach((animation) => (running ? animation.play() : animation.pause()))
    }, [running])

    useEffect(() => {
        if (active === null) return
        const release = (event: globalThis.PointerEvent) => { if (!svg.current?.contains(event.target as Node)) setActive(null) }
        document.addEventListener('pointerdown', release)
        return () => document.removeEventListener('pointerdown', release)
    }, [active])

    const reach = (id: string) => {
        const names = (list: string[]) => list.map((other) => nodes[other][2]).join(', ')
        const from = names(edges.filter(({ to }) => to === id).map((edge) => edge.from))
        const to = names(edges.filter((edge) => edge.from === id).map((edge) => edge.to))
        return `${nodes[id][2]}, ${nodes[id][3]}.${from ? ` From ${from}.` : ''}${to ? ` To ${to}.` : ''}`
    }
    return (
        <svg
            ref={svg}
            className={narrow ? 'pd-diagram pd-diagram--narrow' : 'pd-diagram'}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label={`How ${title} fits together`}
            data-held={active === null ? undefined : ''}
        >
            <defs>
                <marker id={arrow} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 0.5 5 3 0 5.5" />
                </marker>
            </defs>
            {edges.map(({ from, to, points, label }) => (
                <g key={`${from}-${to}`} className={from === active || to === active ? 'pd-edge pd-edge--on' : 'pd-edge'} aria-hidden="true">
                    <path className="pd-edge__line" d={`M${points.map(([x, y]) => `${x} ${y}`).join('L')}`} markerEnd={`url(#${arrow})`} />
                    {label ? <text x={label.x} y={label.y} textAnchor={label.anchor}>{label.text}</text> : null}
                </g>
            ))}
            <g className="pd-dot" aria-hidden="true"><circle r="6" /><circle r="3" /></g>
            {Object.entries(nodes).map(([id, [, , name, role]]) => {
                const { x, y, width: boxWidth } = boxes[id]
                const isOn = id === active || touches(id)
                const box = { x, y, width: boxWidth, height: boxHeight, rx: 7.6 }
                const textX = narrow ? x + 14 : x + boxWidth / 2
                return (
                    <g
                        key={id}
                        data-box={id}
                        className={`pd-node${id === key ? ' pd-node--key' : ''}${isOn ? ' pd-node--on' : ''}`}
                        role="img"
                        aria-label={reach(id)}
                        tabIndex={0}
                        onPointerEnter={(event: PointerEvent) => { if (event.pointerType !== 'touch') setActive(id) }}
                        onPointerLeave={(event: PointerEvent) => { if (event.pointerType !== 'touch') setActive(null) }}
                        // A finger may only be scrolling: a tap holds a box, the next one lets go.
                        onClick={(event: MouseEvent) => {
                            if ((event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch') setActive(active === id ? null : id)
                        }}
                        onFocus={(event: FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) setActive(id) }}
                        onBlur={() => setActive(null)}
                    >
                        <rect {...box} className="pd-node__box" />
                        <rect {...box} className="pd-node__lit" />
                        <text x={textX} y={y + 20}>{name}</text>
                        <text x={textX} y={y + 36} className="pd-node__role">{role}</text>
                    </g>
                )
            })}
        </svg>
    )
}

/** The drawing in its frame: across on wide screens, one box under the other on phones. It rests while off screen. */
export default function ProjectDiagram({ title, diagram, caption }: { title: string; diagram: Diagram; caption?: string }) {
    const frame = useRef<HTMLDivElement>(null)
    const [moving, setMoving] = useState(false)

    useEffect(() => {
        const el = frame.current
        if (!el) return
        const seen = new IntersectionObserver(([entry]) => setMoving(entry.isIntersecting), { threshold: 0.15 })
        seen.observe(el)
        return () => seen.disconnect()
    }, [])

    return (
        <figure className="pd-figure">
            <div ref={frame} className="pd-figure__frame">
                <Drawing title={title} diagram={diagram} moving={moving} />
                <Drawing title={title} diagram={diagram} moving={moving} narrow />
                {diagram.text ? <p className="sr-only">{diagram.text}</p> : null}
            </div>
            <figcaption>{caption ?? diagram.caption ?? `How ${title} fits together`}</figcaption>
        </figure>
    )
}
