// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The portfolio atlas (D-179): three collections drawn as Lucknow-arch
// doorways (S3), a list of real links and a preview. Data comes only from
// src/lib/atlas.js (existing projects and published notes; curated slugs).
//
// Interaction contract
// - A doorway is a real <button aria-pressed>: click, tap or Enter selects its
//   collection. A mouse resting on it for 120 ms selects too (intent delay, so
//   sweeping across the map does not thrash). Nothing ever navigates on hover.
// - Inside a doorway, numbered marks are pointer shortcuts to the same links as
//   the list (aria-hidden, out of the tab order: the list is the accessible
//   path). Hovering a mark or a row previews it; clicking opens the real page.
// - Touch: selection is on `click` only, so a scroll gesture never selects or
//   opens anything. Rows carry their own one-line summary (CSS, hover: none),
//   so nothing depends on hover.
// - Keyboard: Tab reaches the three doorways, arrow keys move between them,
//   Tab continues into the list; focusing a row previews it.

import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { ARCH_PATH } from '../../../lib/arch'
import { pad2 } from '../../../lib/projects'
import PenNote from './PenNote'

const INTENT_MS = 120
// Where the preview panel is shown; keep in step with Atlas.css.
const PREVIEW_MEDIA = '(min-width: 768px) and (hover: hover) and (pointer: fine)'
// A transparent 1x1 GIF: the <img> fallback where the panel is hidden.
const NO_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

const countLabel = (c) => `${c.items.length} ${c.kind === 'note' ? (c.items.length === 1 ? 'note' : 'notes') : (c.items.length === 1 ? 'work' : 'works')}`

/** A doorway mark or list-row face: the project's own screenshot or the
 *  note's cover, so each item is recognisable; its number if the image fails. */
function MarkFace({ item, n }) {
    const [broken, setBroken] = useState(false)
    const src = item.thumb || item.image
    if (!src || broken) return <span className="mark-face mark-face--no">{pad2(n)}</span>
    // Small (192x136, scripts/atlas-thumbs.mjs). Lazy (D-182): on a desktop the
    // doors are in view, so they load right after layout; on phones the doors'
    // marks are display:none and the rows sit below the fold, so they no longer
    // compete with the CSS and fonts for the first paint.
    return (
        <span className="mark-face">
            <img src={src} alt="" width="192" height="136" loading="lazy" decoding="async" onError={() => setBroken(true)} />
        </span>
    )
}

MarkFace.propTypes = { item: PropTypes.object.isRequired, n: PropTypes.number.isRequired }

function Door({ collection, active, marked, onSelect, onPreview, onIntent, onKeyNav, previewKey }) {
    return (
        <div className="door" data-door={collection.id} data-active={active ? '' : undefined} data-marked={marked ? '' : undefined}>
            <svg className="door__arch" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path className="door__fill" d={ARCH_PATH} />
                <path className="door__line" d={ARCH_PATH} vectorEffect="non-scaling-stroke" />
                <path className="door__line door__line--on" d={ARCH_PATH} vectorEffect="non-scaling-stroke" />
            </svg>
            <button
                type="button"
                className="door__btn"
                aria-pressed={active}
                aria-controls="atlas-panel"
                onClick={() => onSelect(collection.id)}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') onIntent(collection.id) }}
                onPointerLeave={(e) => { if (e.pointerType === 'mouse') onIntent(null) }}
                onKeyDown={(e) => onKeyNav(e, collection.id)}
            >
                <span className="door__no">{collection.no}<span className="door__kicker"> · {collection.kicker}</span></span>
                <span className="door__label">
                    {collection.short}
                    {/* Pen loop: drawn while a hero phrase points here (D-179). */}
                    <svg className="door__ring" viewBox="0 0 120 56" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                        <path d="M101 11C84 2.5 35 1.5 15 12.5C-1.5 21.5 4 42 30 49C60 56.5 104 50 113.5 34C120 22 106 8.5 81 5" pathLength="1" />
                    </svg>
                </span>
                {/* The name is the visible text plus this (WCAG 2.5.3, D-182). */}
                <span className="sr-only">: {collection.label},</span>
                <span className="door__count">{countLabel(collection)}</span>
                <span className="door__tick" aria-hidden="true" />
            </button>
            <span className="door__marks" aria-hidden="true">
                {collection.items.map((item, i) => (
                    <Link
                        key={item.key}
                        to={item.href}
                        tabIndex={-1}
                        className="door__mark"
                        data-on={previewKey === item.key ? '' : undefined}
                        data-cursor="Open"
                        onPointerEnter={(e) => {
                            if (e.pointerType !== 'mouse') return
                            onSelect(collection.id, item.key)
                            onPreview(item.key)
                        }}
                    >
                        <MarkFace item={item} n={i + 1} />
                    </Link>
                ))}
            </span>
        </div>
    )
}

Door.propTypes = {
    collection: PropTypes.object.isRequired,
    active: PropTypes.bool,
    marked: PropTypes.bool,
    onSelect: PropTypes.func.isRequired,
    onPreview: PropTypes.func.isRequired,
    onIntent: PropTypes.func.isRequired,
    onKeyNav: PropTypes.func.isRequired,
    previewKey: PropTypes.string,
}

function Preview({ item, collection, index }) {
    const [broken, setBroken] = useState(false)
    useEffect(() => setBroken(false), [item?.key])
    if (!item) return null
    const image = item.image && !broken ? item.image : null
    const isBridge = Boolean(item.between)
    return (
        <article className="atlas-preview" key={item.key}>
            <div className={`atlas-preview__frame${image ? '' : ' atlas-preview__frame--plate'}`}>
                {image ? (
                    // The largest image above the fold on wide screens (their
                    // LCP), so it is fetched first (D-181). The panel shows only
                    // under PREVIEW_MEDIA (Atlas.css); elsewhere the empty data
                    // image means no download at all (D-182).
                    <picture>
                        <source media={PREVIEW_MEDIA} srcSet={image} />
                        <img src={NO_IMAGE} alt="" width="480" height="300" loading="eager" fetchpriority="high" decoding="async" onError={() => setBroken(true)} />
                    </picture>
                ) : (
                    <span className="atlas-preview__plate" aria-hidden="true">
                        <span className="atlas-preview__plate-no">{index >= 0 ? pad2(index + 1) : '↔'}</span>
                        <span className="atlas-preview__plate-of">{index >= 0 ? `of ${pad2(collection.items.length)} · ${collection.kicker}` : 'In both collections'}</span>
                    </span>
                )}
            </div>
            <p className="atlas-preview__tag">
                {isBridge ? 'In both: AI & ML and Full stack' : `${collection.short}${item.categories.length ? ` · ${item.categories.join(' / ')}` : ''}`}
            </p>
            <h3 className="atlas-preview__title">{item.title}</h3>
            <p className="atlas-preview__summary">{item.summary}</p>
            {item.stack.length ? <p className="atlas-preview__stack">{item.stack.join(' · ')}</p> : null}
            <Link to={item.href} className="text-link atlas-preview__go" data-cursor="Open">
                <span className="text-link__label">{item.action} <span aria-hidden="true">→</span></span>
            </Link>
        </article>
    )
}

Preview.propTypes = { item: PropTypes.object, collection: PropTypes.object.isRequired, index: PropTypes.number }

function Atlas({ atlas, cat, previewKey, onSelect, onPreview, hintMuted, marked, hint = true }) {
    const { collections, bridges } = atlas
    const intentRef = useRef(0)
    // Switch animations run only once the reader has changed world, so React
    // taking over the static shell's identical atlas replays nothing (D-181).
    const firstCat = useRef(cat)
    const movedRef = useRef(false)
    if (cat !== firstCat.current || previewKey) movedRef.current = true
    const doorsRef = useRef(null)
    const current = collections.find((c) => c.id === cat) || collections[0]
    const pool = current ? [...current.items, ...(current.id === 'ai' || current.id === 'full' ? bridges : [])] : []
    const item = pool.find((i) => i.key === previewKey) || current?.items[0]

    const onIntent = useCallback((id) => {
        window.clearTimeout(intentRef.current)
        if (id) intentRef.current = window.setTimeout(() => onSelect(id, null, 'hover'), INTENT_MS)
    }, [onSelect])
    useEffect(() => () => window.clearTimeout(intentRef.current), [])

    const onKeyNav = useCallback((event, id) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
        if (!step) return
        event.preventDefault()
        const i = collections.findIndex((c) => c.id === id)
        const next = collections[(i + step + collections.length) % collections.length]
        doorsRef.current?.querySelector(`[data-door="${next.id}"] .door__btn`)?.focus()
        onSelect(next.id)
    }, [collections, onSelect])

    const previewMouse = (key) => (e) => { if (e.pointerType === 'mouse') onPreview(key) }
    const previewFocus = (key) => (e) => { if (e.currentTarget.matches(':focus-visible')) onPreview(key) }

    if (!current) return null
    const showBridges = bridges.length > 0 && collections[0]?.id === 'ai' && collections[1]?.id === 'full'

    return (
        <section className="atlas" id="atlas" data-cat={current.id} data-moved={movedRef.current ? '' : undefined} aria-labelledby="atlas-title">
            <header className="atlas__head">
                <h2 id="atlas-title" className="atlas__fig">Fig. 1 — The work, mapped</h2>
                <span className="atlas__credit">Curated, not generated</span>
            </header>

            <div className="atlas__map">
                {hint ? <PenNote variant="dip-down" arrowAfter className="atlas__hint" fine="pick a world." coarse="tap a world." muted={hintMuted} delay={900} /> : null}
                <div ref={doorsRef} className="atlas__doors" style={{ '--doors': collections.length }}>
                    {collections.map((c) => (
                        <Door
                            key={c.id}
                            collection={c}
                            active={c.id === current.id}
                            marked={c.id === marked}
                            onSelect={onSelect}
                            onPreview={onPreview}
                            onIntent={onIntent}
                            onKeyNav={onKeyNav}
                            previewKey={item?.key}
                        />
                    ))}
                </div>
                {showBridges ? (
                    <div className="atlas__bridge" aria-hidden="true">
                        <svg className="atlas__bridge-line" viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false">
                            <path d="M4 38C24 30 34 10 50 8C66 10 76 30 96 38" vectorEffect="non-scaling-stroke" />
                        </svg>
                        {bridges.map((b, i) => (
                            <Link
                                key={b.key}
                                to={b.href}
                                tabIndex={-1}
                                className="atlas__bridge-node"
                                style={{ '--i': i }}
                                data-on={item?.key === b.key ? '' : undefined}
                                data-cursor="Open"
                                title={b.title}
                                onPointerEnter={(e) => {
                                    if (e.pointerType !== 'mouse') return
                                    if (current.id !== 'ai' && current.id !== 'full') onSelect('full', b.key)
                                    onPreview(b.key)
                                }}
                            />
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="atlas__panel" id="atlas-panel">
                <div className="atlas__list" key={current.id}>
                    <p className="atlas__panel-head">
                        <span>{current.no}</span> {current.label} <span className="atlas__panel-count">· {countLabel(current)}</span>
                    </p>
                    <ol className="atlas__rows">
                        {current.items.map((it, i) => (
                            <li key={it.key} style={{ '--i': i }}>
                                <Link
                                    to={it.href}
                                    className="atlas-row"
                                    data-on={item?.key === it.key ? '' : undefined}
                                    data-cursor="Open"
                                    onPointerEnter={previewMouse(it.key)}
                                    onFocus={previewFocus(it.key)}
                                >
                                    <span className="atlas-row__face" aria-hidden="true"><MarkFace item={it} n={i + 1} /></span>
                                    <span className="atlas-row__body">
                                        <span className="atlas-row__title">{it.title}</span>
                                        {it.stack.length ? <span className="atlas-row__stack">{it.stack.join(' · ')}</span> : null}
                                        <span className="atlas-row__summary">{it.summary}</span>
                                    </span>
                                    <span className="atlas-row__arrow" aria-hidden="true">→</span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                    {showBridges && (current.id === 'ai' || current.id === 'full') ? (
                        <p className="atlas__also">
                            <span>Also in both:</span>{' '}
                            {bridges.map((b, i) => (
                                <span key={b.key}>
                                    <Link
                                        to={b.href}
                                        className="atlas__also-link"
                                        data-on={item?.key === b.key ? '' : undefined}
                                        onPointerEnter={previewMouse(b.key)}
                                        onFocus={previewFocus(b.key)}
                                    >
                                        {b.title.split(' (')[0]}
                                    </Link>
                                    {i < bridges.length - 1 ? ', ' : null}
                                </span>
                            ))}
                        </p>
                    ) : null}
                </div>
                <Preview item={item} collection={current} index={current.items.findIndex((i) => i.key === item?.key)} />
            </div>

            <p className="atlas__foot">
                <Link to={current.kind === 'note' ? '/blog' : '/projects'} className="text-link text-link--muted">
                    <span className="text-link__label">{current.kind === 'note' ? 'All engineering notes' : 'All projects'} <span aria-hidden="true">→</span></span>
                </Link>
            </p>
        </section>
    )
}

Atlas.propTypes = {
    atlas: PropTypes.shape({ collections: PropTypes.array.isRequired, bridges: PropTypes.array.isRequired }).isRequired,
    cat: PropTypes.string,
    previewKey: PropTypes.string,
    onSelect: PropTypes.func.isRequired,
    onPreview: PropTypes.func.isRequired,
    hintMuted: PropTypes.bool,
    marked: PropTypes.string,
    hint: PropTypes.bool,
}

export default memo(Atlas)
