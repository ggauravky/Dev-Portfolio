// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The pages the 404 can point to. The app imports it; the build writes the same
// list into the static 404 (scripts/build-404-egg.mjs).

import { getPublishedBlogArchive } from '../data/blogsData.js'
import { servicesData } from '../data/servicesData.js'
import { RANKED_PROJECTS } from './projects.js'

export const pageList = () => [
    { path: '/projects', title: 'Projects', also: 'project work portfolio' },
    { path: '/blog', title: 'Blog', also: 'notes note posts articles writing' },
    { path: '/about', title: 'About', also: 'me bio contact' },
    { path: '/services', title: 'Services', also: 'service pricing hire' },
    { path: '/journey', title: 'Journey', also: 'education certificates timeline' },
    { path: '/#skills', title: 'Skills', also: 'skill stack' },
    { path: '/updates', title: 'Updates', also: 'changelog' },
    { path: '/support', title: 'Support my work', also: 'donate' },
    { path: '/booknow', title: 'Book a service', also: 'booking checkout' },
    { path: '/login', title: 'Sign in', also: 'signin signup register account' },
    { path: '/privacy', title: 'Privacy', also: 'policy' },
    { path: '/terms', title: 'Terms', also: 'conditions' },
    { path: '/refund', title: 'Refunds', also: 'cancellation' },
    { path: '/resume.pdf', title: 'Resume', also: 'cv' },
    ...servicesData.map(({ path, title }) => ({ path, title })),
    ...RANKED_PROJECTS.map(({ slug, title }) => ({ path: `/projects/${slug}`, title })),
    ...getPublishedBlogArchive().map(({ slug, title }) => ({ path: `/blog/${slug}`, title })),
]
