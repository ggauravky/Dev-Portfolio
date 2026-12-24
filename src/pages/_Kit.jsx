// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Dev-only preview of the current design (/_kit, docs/redesign). Mounted only when
// import.meta.env.DEV, so it is not in the production bundle and has no
// vercel.json rewrite. Each redesign task adds the parts it builds.

import { useState } from 'react'
import PropTypes from 'prop-types'
import { FileText } from 'lucide-react'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import Reveal from '../components/layout/Reveal'
import SectionHeader from '../components/layout/SectionHeader'
import Button from '../components/controls/Button'
import CopyButton from '../components/controls/CopyButton'
import TextLink from '../components/controls/TextLink'
import { getThemeChoice, setThemeChoice } from '../lib/theme'

const CHOICES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]
const TEXT = [
    ['ink', 'Headings, filled button'],
    ['strong', 'Lead, row titles'],
    ['text', 'Descriptions, post body'],
    ['muted', 'Body, navbar'],
    ['meta', 'Labels, dates, tools'],
    ['faint', 'Row index, separators'],
]
const SURFACES = ['bg', 'panel', 'plate', 'selected', 'line', 'control']
const ACCENTS = [
    ['#5eead4', 'InsightAudio'],
    ['#fcd34d', 'RAG-Based AI Teaching Assistant'],
    ['#7dd3fc', 'Real-Time Chat App'],
    ['#f9a8d4', 'InstaX'],
]
const HEAT = [0, 1, 2, 3, 4]
const EMAIL = 'gaurav.ky.work@gmail.com'

function Section({ id, title, link, hint, children }) {
    return (
        <section aria-labelledby={id} className="pb-12">
            <Reveal><SectionHeader id={id} label={title} link={link} hint={hint} /></Reveal>
            <Reveal order={1} className="ds-inset pt-8">{children}</Reveal>
        </section>
    )
}

Section.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    link: PropTypes.object,
    hint: PropTypes.string,
    children: PropTypes.node.isRequired,
}

function Kit() {
    const [choice, setChoice] = useState(getThemeChoice)
    const [loading, setLoading] = useState(false)
    const load = () => {
        setLoading(true)
        setTimeout(() => setLoading(false), 1500)
    }
    const choose = (next) => {
        setThemeChoice(next)
        setChoice(next)
    }

    return (
        <Page>
            <BackRow href="/" label="home">
            <div role="group" aria-label="Theme" className="flex gap-1">
                {CHOICES.map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={choice === value}
                        onClick={() => choose(value)}
                        className={`min-h-[44px] rounded-ds-control px-4 font-mono text-fs-meta ${choice === value ? 'bg-ds-selected text-ds-ink' : 'text-ds-muted hover:text-ds-ink'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>
            </BackRow>
            <header className="ds-inset pb-8">
                <h1 className="font-serif text-fs-title text-ds-ink">Design preview</h1>
                <p className="mt-3 text-fs-body text-ds-muted">Layout parts and controls. The navbar and footer are the site’s own.</p>
            </header>

            <Section id="controls" title="Buttons and links" link={{ label: 'all projects', href: '/projects' }}>
                <div className="flex flex-wrap items-center gap-3">
                    <Button kind="solid" href="/resume.pdf" external icon={FileText}>resume</Button>
                    <Button href="https://github.com/ggauravky" external>github</Button>
                    <Button icon={FileText} loading={loading} onClick={load}>try loading</Button>
                    <Button disabled>disabled</Button>
                </div>
                <p className="mt-6 max-w-ds-measure text-fs-body text-ds-muted">
                    A link in a sentence has a quiet solid line. Point at <TextLink href="/projects">the projects page, which has a long enough name to wrap on a phone</TextLink> and the line becomes the stitch.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-8">
                    <CopyButton value={EMAIL} label={EMAIL} />
                    <CopyButton value={EMAIL} look="outline" size="md" />
                    <CopyButton value={EMAIL} iconOnly name="Copy email address" tip={EMAIL} />
                </div>
            </Section>

            <Section id="type" title="Type">
                <p className="font-serif text-fs-title text-ds-ink">Gaurav Kumar Yadav</p>
                <p className="mt-4 max-w-ds-measure text-fs-lead text-ds-strong">Full-stack developer working with AI and machine learning.</p>
                <p className="mt-6 text-fs-row font-medium text-ds-strong">Row title in Inter</p>
                <p className="mt-1 max-w-ds-measure text-fs-desc text-ds-text">Descriptions use Inter at a slightly smaller size, with enough line spacing to read in short blocks.</p>
                <p className="mt-6 max-w-ds-measure font-serif text-fs-post text-ds-text">Posts use Newsreader for the body. It stays comfortable over a long read. <em>Italics are for the line under a post title and for the contents list.</em></p>
                <p className="mt-6 font-mono text-fs-meta text-ds-meta">2026 / python / 12 commits / 0123456789 → ↗</p>
                <p className="mt-2 font-mono text-fs-fact text-ds-faint">Small facts and row indexes</p>
            </Section>

            <Section id="text-colours" title="Text colours">
                <ul className="grid gap-3 sm:grid-cols-2">
                    {TEXT.map(([token, use]) => (
                        <li key={token} style={{ color: `var(--${token})` }}>
                            <span className="font-mono text-fs-meta">{token}</span>
                            <span className="ml-3 text-fs-desc">{use}</span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="surfaces" title="Surfaces and activity levels">
                <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                    {SURFACES.map((token) => (
                        <li key={token} className="font-mono text-fs-fact text-ds-meta">
                            <span className="mb-2 block h-12 rounded-ds-row border border-ds-control" style={{ background: `var(--${token})` }} />
                            {token}
                        </li>
                    ))}
                </ul>
                <div className="mt-6 flex gap-1" role="img" aria-label="Five activity levels, from none to most">
                    {HEAT.map((level) => (
                        <span key={level} className="h-3 w-3 rounded-sm" style={{ background: `var(--heat-${level})` }} />
                    ))}
                </div>
            </Section>

            <Section id="accents" title="Project accents" hint="one per project">
                <ul>
                    {ACCENTS.map(([accent, name]) => (
                        <li key={name} style={{ '--accent-base': accent }} className="flex items-center gap-4 border-b border-ds-line py-3 last:border-0">
                            <span className="h-3 w-3 rounded-sm bg-ds-accent" />
                            <span className="text-fs-row font-medium text-ds-strong">{name}</span>
                            <span className="ml-auto font-mono text-fs-meta text-ds-accent">accent text</span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="stitch" title="Stitch and corners">
                <div className="h-px text-ds-ink" style={{ background: 'var(--stitch)' }} />
                <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <li className="grid h-16 place-items-center rounded-ds-control border border-ds-control font-mono text-fs-fact text-ds-meta">control</li>
                    <li className="grid h-16 place-items-center rounded-ds-row border border-ds-control font-mono text-fs-fact text-ds-meta">row</li>
                    <li className="grid h-16 place-items-center rounded-ds-card border border-ds-control font-mono text-fs-fact text-ds-meta">card</li>
                    <li className="grid h-16 place-items-center rounded-ds-dialog border border-ds-control bg-ds-panel font-mono text-fs-fact text-ds-meta shadow-dialog">dialog</li>
                </ul>
            </Section>
        </Page>
    )
}

export default Kit
