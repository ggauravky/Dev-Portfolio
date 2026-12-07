// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The eight main sections, in order (D-140). The desktop pill, the mobile menu
// and the command palette all read this list.

export const NAV_PAGES = [
    { path: '/', name: 'Home' },
    { path: '/about', name: 'About' },
    { path: '/projects', name: 'Projects' },
    { path: '/journey', name: 'Journey' },
    { path: '/skills', name: 'Skills' },
    { path: '/services', name: 'Services' },
    { path: '/blog', name: 'Blog' },
    { path: '/contact', name: 'Contact' },
]

export const isCurrentPath = (pathname, path) =>
    path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`)

/** Index of the current section in NAV_PAGES, or -1 (e.g. /booknow). */
export const currentNavIndex = (pathname) => NAV_PAGES.findIndex((page) => isCurrentPath(pathname, page.path))

const IS_APPLE = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
export const SHORTCUT_LABEL = IS_APPLE ? '⌘K' : 'Ctrl K'

export const openSearch = () => window.dispatchEvent(new CustomEvent('open-command-palette'))
export const prefetchSearch = () => window.dispatchEvent(new CustomEvent('prefetch-command-palette'))
