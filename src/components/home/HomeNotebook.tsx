// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Link } from 'react-router-dom'
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import home from 'virtual:home-data'
import { dayLabel } from '../../lib/heatmap'

const POSTS = home.posts

export default function HomeNotebook() {
    if (POSTS.length === 0) return null
    return (
        <section className="hm-section" aria-labelledby="notebook">
            <Reveal><SectionHeader id="notebook" label="Notebook" link={{ label: 'All posts', href: '/blog' }} /></Reveal>
            <ul className="hm-list">
                {POSTS.map((post, i) => (
                    <Reveal as="li" key={post.slug} order={i + 1}>
                        <Link to={`/blog/${post.slug}`} className="hm-line ds-inset">
                            <span className="hm-line__title">{post.title}</span>
                            <time className="hm-line__date" dateTime={post.publishedDate}>{dayLabel(post.publishedDate)}</time>
                        </Link>
                    </Reveal>
                ))}
            </ul>
        </section>
    )
}
