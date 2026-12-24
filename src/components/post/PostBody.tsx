// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The body of a structured post (src/data/blogs/*.json). scripts/medium-export
// handles the same block types.

import { useMemo, useRef } from 'react'
import { useMoreRight } from '../../lib/moreRight'
import Figure from './Figure'
import type { PostImage } from './Figure'
import type { Heading } from './ReadingProgress'

type Block =
    | { type: 'paragraph' | 'subheading'; text: string }
    | { type: 'list'; ordered?: boolean; items: string[] }
    | { type: 'metric'; label: string; value: string; context?: string }
    | { type: 'note'; title?: string; text: string }
    | { type: 'table'; caption: string; columns: string[]; rows: string[][] }
    | { type: 'image'; imageId: string }
type Section = { id: string; title: string; blocks: Block[] }
export type StructuredPost = {
    coverImageId: string
    images: PostImage[]
    sections: Section[]
    references: { url: string; title: string; publisher: string }[]
    disclaimer?: string
}

export const postHeadings = (post: StructuredPost): Heading[] => post.sections.map(({ id, title }) => ({ id, text: title }))

const slugOf = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
const subheadingId = (section: Section, text: string, index: number) => `${section.id}-${slugOf(text) || `detail-${index + 1}`}`

function HeadingRow({ id, level, children }: { id: string; level: 2 | 3; children: string }) {
    const Tag = level === 2 ? 'h2' : 'h3'
    return (
        <div className={`po-h po-h--${level}`}>
            <Tag id={id}>{children}</Tag>
            <a href={`#${id}`} aria-label={`Link to: ${children}`}>#</a>
        </div>
    )
}

function Table({ caption, columns, rows }: Extract<Block, { type: 'table' }>) {
    const frame = useRef<HTMLDivElement>(null)
    useMoreRight(frame)
    return (
        <div ref={frame} className="po-table" role="region" aria-label={caption} tabIndex={0}>
            <table>
                <caption>{caption}</caption>
                <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
                <tbody>
                    {rows.map((row, r) => (
                        <tr key={r}>
                            {row.map((cell, c) => (c === 0 ? <th key={c} scope="row">{cell}</th> : <td key={c}>{cell}</td>))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default function PostBody({ post }: { post: StructuredPost }) {
    const images = useMemo(() => new Map(post.images.map((image) => [image.id, image])), [post])
    // Figures are numbered in reading order. The cover is for sharing, not the text.
    const numbers = useMemo(() => {
        const ids = post.sections.flatMap(({ blocks }) => blocks)
            .flatMap((block) => (block.type === 'image' && block.imageId !== post.coverImageId && images.has(block.imageId) ? [block.imageId] : []))
        return new Map([...new Set(ids)].map((id, index) => [id, index + 1]))
    }, [post, images])

    const render = (block: Block, section: Section, index: number) => {
        switch (block.type) {
            case 'paragraph':
                return <p key={index}>{block.text}</p>
            case 'subheading':
                return <HeadingRow key={index} level={3} id={subheadingId(section, block.text, index)}>{block.text}</HeadingRow>
            case 'list': {
                const List = block.ordered ? 'ol' : 'ul'
                return <List key={index}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</List>
            }
            case 'metric':
                return (
                    <div key={index} className="po-metric">
                        <dl><div><dt>{block.label}</dt><dd>{block.value}</dd></div></dl>
                        {block.context ? <p>{block.context}</p> : null}
                    </div>
                )
            case 'note':
                return (
                    <aside key={index} className="po-note" aria-label={block.title || 'Note'}>
                        {block.title ? <strong>{block.title}</strong> : null}
                        <p>{block.text}</p>
                    </aside>
                )
            case 'table':
                return <Table key={index} {...block} />
            case 'image': {
                const image = images.get(block.imageId)
                const number = numbers.get(block.imageId)
                return image && number ? <Figure key={index} image={image} number={number} /> : null
            }
            default:
                return null
        }
    }

    return (
        <div className="po-text">
            {post.sections.map((section) => (
                <section key={section.id} aria-labelledby={section.id}>
                    <HeadingRow level={2} id={section.id}>{section.title}</HeadingRow>
                    {section.blocks.map((block, index) => render(block, section, index))}
                </section>
            ))}
            <section className="po-sources" aria-labelledby="sources">
                <h2 id="sources">Sources and further reading</h2>
                <ol>
                    {post.references.map((reference) => (
                        <li key={reference.url}>
                            <a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title}</a>
                            <span>{reference.publisher}</span>
                        </li>
                    ))}
                </ol>
            </section>
            {post.disclaimer ? <p className="po-disclaimer">{post.disclaimer}</p> : null}
        </div>
    )
}
