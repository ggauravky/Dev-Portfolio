// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Opens the search dialog, which App.jsx owns and loads on first use.

const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)

export const SEARCH_KEYS = isApple ? '⌘K' : 'Ctrl K'
export const SEARCH_ARIA_KEYS = isApple ? 'Meta+K' : 'Control+K'

export const openSearch = () => window.dispatchEvent(new CustomEvent('open-command-palette'))
export const prefetchSearch = () => window.dispatchEvent(new CustomEvent('prefetch-command-palette'))
