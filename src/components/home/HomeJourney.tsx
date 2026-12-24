// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Link } from 'react-router-dom'
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import home from 'virtual:home-data'
import { shortDateLabel } from '../../lib/dates'
import { journeyHref } from '../../lib/journeyLink'

const LATEST = home.journey

export default function HomeJourney() {
    return (
        <section className="hm-section" aria-labelledby="journey">
            <Reveal><SectionHeader id="journey" label="Journey" link={{ label: 'Full journey', href: '/journey' }} /></Reveal>
            <ul className="hm-list">
                {LATEST.map((entry, i) => (
                    <Reveal as="li" key={entry.id} order={i + 1}>
                        <Link to={journeyHref(entry.id)} className="hm-line ds-inset">
                            <span className="hm-line__title">{entry.title}</span>
                            <span className="hm-line__date">{shortDateLabel(entry.dateLabel)}</span>
                            <span className="hm-line__note">{entry.organization}, {entry.category.toLowerCase()}</span>
                        </Link>
                    </Reveal>
                ))}
            </ul>
        </section>
    )
}
