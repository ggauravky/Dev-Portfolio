// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Build-time only (scripts/atlas-shell.js, D-181): the real <Atlas> rendered
// to static HTML for the Home shell in index.html, so the collections, titles,
// thumbnails and preview paint with the hero instead of after the app boots.
// Same component, same data, same first state as HomeHero, so React's first
// commit is identical markup. The pen hint is left out: it arrives with the
// app as an annotation (and would otherwise redraw at the handoff).
// Never imported by the client bundle.
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import Atlas from './Atlas'
import { defaultCat, getAtlas } from '../../../lib/atlas'

const noop = () => {}

export function renderAtlasShell() {
    const atlas = getAtlas()
    return renderToStaticMarkup(
        <MemoryRouter>
            <Atlas atlas={atlas} cat={defaultCat(atlas)} previewKey={null} onSelect={noop} onPreview={noop} hint={false} />
        </MemoryRouter>,
    )
}
