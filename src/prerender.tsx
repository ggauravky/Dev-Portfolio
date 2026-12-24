// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Build only (scripts/route-heads.js): the public pages, rendered by the same
// components the browser runs, so every page's text and links are in its HTML
// before any script. Home and posts have their own (homeShell.tsx, postShell.tsx).

import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Route, Routes, StaticRouter } from 'react-router-dom'
import About from './pages/About'
import Blog from './pages/Blog'
import Journey from './pages/Journey'
import Privacy from './pages/Privacy'
import ProjectDetail from './pages/ProjectDetail'
import Projects from './pages/Projects'
import Refund from './pages/Refund'
import ServiceDetail from './pages/ServiceDetail'
import Services from './pages/Services'
import Terms from './pages/Terms'
import Updates from './pages/Updates'
import HomeActivity from './components/home/HomeActivity'
import HomeContact from './components/home/HomeContact'
import HomeJourney from './components/home/HomeJourney'
import HomeNotebook from './components/home/HomeNotebook'
import HomeSkills from './components/home/HomeSkills'
import HomeTop from './components/home/HomeTop'
import { renderPostBodies } from './components/post/postShell'
import { getPublishedBlogs } from './data/blogsData'
import { projectsData } from './data/projectsData'
import { servicesData } from './data/servicesData'
import { PortfolioStudy } from './lib/routeChunks'

// Loaded on demand in the browser; here it has to be ready before rendering.
await PortfolioStudy.preload()

// Effects never run here, so React's advice about layout effects is only noise.
const report = console.error
console.error = (...args: unknown[]) => { if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) report(...args) }

const PAGES: Record<string, ComponentType> = {
    '/about': About, '/journey': Journey, '/projects': Projects, '/services': Services,
    '/updates': Updates, '/privacy': Privacy, '/terms': Terms, '/refund': Refund,
}
const SERVICES: { slug: string; path: string }[] = servicesData
const PATHS = [
    ...Object.keys(PAGES),
    ...projectsData.map(({ slug }: { slug: string }) => `/projects/${slug}`),
    ...SERVICES.map(({ path }) => path),
]

/** Each page's `<main>`, by path. Home and the notes have their own static copy. */
export const renderPages = (): Record<string, string> => Object.fromEntries(PATHS.map((path) => [path, renderToStaticMarkup(
    <StaticRouter location={path}>
        <Routes>
            {Object.entries(PAGES).map(([page, Page]) => <Route key={page} path={page} element={<Page />} />)}
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            {SERVICES.map(({ slug, path: page }) => <Route key={page} path={page} element={<ServiceDetail forcedSlug={slug} />} />)}
        </Routes>
    </StaticRouter>,
)]))

const renderHome = () => renderToStaticMarkup(
    <StaticRouter location="/">
        <HomeTop><HomeJourney /><HomeNotebook /><HomeSkills /><HomeActivity /><HomeContact /></HomeTop>
    </StaticRouter>,
)

type Note = { slug: string; title: string; subtitle?: string }

/** Every public page's text, for the Markdown copies (scripts/ai-resources.js). */
export function renderPublicPages(): Record<string, string> {
    const bodies = renderPostBodies()
    const notes = (getPublishedBlogs() as unknown as Note[]).map(({ slug, title, subtitle }) => {
        const head = <><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}</>
        return [`/blog/${slug}`, renderToStaticMarkup(head) + bodies[`/blog/${slug}`]]
    })
    return {
        ...renderPages(),
        '/': renderHome(),
        '/blog': renderToStaticMarkup(<StaticRouter location="/blog"><Blog /></StaticRouter>),
        ...Object.fromEntries(notes),
    }
}
