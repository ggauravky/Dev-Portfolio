// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The hero's two pathways (D-184), each one link and nothing else to click:
// - The Work Index (/projects): an editorial index entry between two rules,
//   a drawn stack of sheets and a lime arrow cell. Hover/focus fans the
//   sheets, runs the lime segment along the rule and swaps the arrow.
// - The Recruiter Shortcut (/recruiter): a handwritten invitation (D-185).
//   "short on time?" and its pen curve sit above the Fraunces title; they
//   step aside while the link is inspected and come back, every time (D-180
//   rhythm). Two curves are drawn, one per composition, and CSS shows one.
// Motion is CSS only (transform/opacity), so there is no state and no render
// on hover. The same markup is in the static shell (index.html).

import { Link } from 'react-router-dom'
import { CASE_STUDY_COUNT, RANKED_PROJECTS } from '../../../lib/projects'
import { PenStroke } from './PenNote'

/** Three sheets of a collection, drawn at 1:1 (48 x 56) so every line is 1px. */
function Sheets() {
    return (
        <svg className="wi__sheets" viewBox="0 0 48 56" width="48" height="56" focusable="false" aria-hidden="true">
            <g className="wi__sheet wi__sheet--back">
                <rect x="10.5" y="6.5" width="30" height="40" rx="1" />
            </g>
            <g className="wi__sheet wi__sheet--mid">
                <rect x="8.5" y="9.5" width="30" height="40" rx="1" />
            </g>
            <g className="wi__sheet wi__sheet--front">
                <path className="wi__page" d="M6.5 12.5h21l7 7v29a1 1 0 0 1-1 1h-27a1 1 0 0 1-1-1v-35a1 1 0 0 1 1-1Z" />
                <path className="wi__fold" d="M27.5 12.5v7h7" />
                <path className="wi__ink" d="M10.5 26.5h14M10.5 31.5h19M10.5 36.5h11" />
                <path className="wi__tab" d="M10.5 18.5h7" />
            </g>
        </svg>
    )
}

const Arrow = ({ className }) => (
    <svg className={className} viewBox="0 0 16 16" width="16" height="16" focusable="false" aria-hidden="true">
        <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
)

export default function HeroActions() {
    return (
        <div className="hh__actions">
            <div className="hh__paths">
                <Link to="/projects" className="wi">
                    <span className="wi__label">01 / The work index</span>
                    <Sheets />
                    <span className="wi__title">Explore my work</span>
                    <span className="wi__meta">{RANKED_PROJECTS.length} projects · {CASE_STUDY_COUNT} case studies</span>
                    <span className="wi__cell" aria-hidden="true">
                        <Arrow className="wi__arrow" />
                        <Arrow className="wi__arrow wi__arrow--next" />
                    </span>
                </Link>
                <Link to="/recruiter" className="rs">
                    <span className="pen-note rs__note" aria-hidden="true" style={{ '--pen-delay': '1020ms' }}>
                        <PenStroke variant="drop-left" className="rs__curve rs__curve--narrow" />
                        <span className="pen-note__text">short on time?</span>
                        <PenStroke variant="swoop-down" className="rs__curve rs__curve--wide" />
                    </span>
                    <span className="rs__head">
                        <span className="rs__title">Recruiter view</span>
                        <Arrow className="rs__arrow" />
                    </span>
                </Link>
            </div>
        </div>
    )
}
