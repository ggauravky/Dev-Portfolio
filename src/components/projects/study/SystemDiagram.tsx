// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useId } from 'react'
import { system } from '../../../data/portfolioStudy'

const { nodes, columns, paths } = system
const WIDTH = 700
const NODE_W = 132
const NODE_H = 44
const ROW = 56
const TOP = 34
const COLUMN = (WIDTH - 2 - NODE_W) / (columns.length - 1)

const at = (id: string) => ({ x: 1 + nodes[id].column * COLUMN, y: TOP + nodes[id].row * ROW })
const HEIGHT = TOP + Math.max(...Object.values(nodes).map(({ row }) => row)) * ROW + NODE_H + 2

/** Every line, once: along each path, then from its last part to each service. */
const EDGES = paths.flatMap(({ through, ends }) => {
    const chain: readonly string[] = through
    const last = chain[chain.length - 1]
    return [
        ...chain.slice(1).map((to, i) => [chain[i], to] as const),
        ...ends.map((to) => [last, to] as const),
    ]
})

/** Sideways, turning in the gap just before the next column. */
function line(from: string, to: string) {
    const a = at(from)
    const b = at(to)
    const y1 = a.y + NODE_H / 2
    const y2 = b.y + NODE_H / 2
    const turn = b.x - (COLUMN - NODE_W) / 2 - (from === 'chat' ? 8 : 0)
    return `M${a.x + NODE_W} ${y1}H${y1 === y2 ? b.x - 3 : `${turn}V${y2}H${b.x - 3}`}`
}

function Box({ id }: { id: string }) {
    return (
        <span className="st-box">
            <strong>{nodes[id].name}</strong>
            <small>{nodes[id].role}</small>
        </span>
    )
}

const Down = () => <svg className="st-chain__arrow" viewBox="0 0 9 22" aria-hidden="true"><path d="M4.5 0V20M1.5 17l3 3 3-3" /></svg>

/** One drawing on a wide screen; one short column per path on a phone. */
export default function SystemDiagram() {
    const arrow = useId()
    return (
        <figure className="st-system">
            <svg className="st-system__wide" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="What talks to what. The same is written below, under Read this as text.">
                <defs>
                    <marker id={arrow} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                        <path d="M0 0.5 5 3 0 5.5" />
                    </marker>
                </defs>
                {columns.map((name, i) => <text key={name} className="st-system__column" x={1 + i * COLUMN + NODE_W / 2} y="14">{name}</text>)}
                {EDGES.map(([from, to]) => <path key={`${from}-${to}`} className="st-system__edge" d={line(from, to)} markerEnd={`url(#${arrow})`} />)}
                {Object.entries(nodes).map(([id, { name, role }]) => {
                    const { x, y } = at(id)
                    return (
                        <g key={id} className={id === 'chat' ? 'st-node st-node--key' : 'st-node'}>
                            <rect x={x} y={y} width={NODE_W} height={NODE_H} rx="7.6" />
                            <text x={x + NODE_W / 2} y={y + 19}>{name}</text>
                            <text x={x + NODE_W / 2} y={y + 34} className="st-node__role">{role}</text>
                        </g>
                    )
                })}
            </svg>

            <ul className="st-system__narrow">
                {paths.map(({ name, through, ends }) => (
                    <li key={name}>
                        <p>{name}</p>
                        <ol className="st-chain">
                            {through.map((id, i) => <li key={id}>{i ? <Down /> : null}<Box id={id} /></li>)}
                            {ends.length ? <li className="st-chain__ends"><Down />{ends.map((id) => <Box key={id} id={id} />)}</li> : null}
                        </ol>
                    </li>
                ))}
            </ul>
            <figcaption>{system.note}</figcaption>
        </figure>
    )
}
