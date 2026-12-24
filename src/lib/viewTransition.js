// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { prefersReducedMotion } from './motion'
import { ProjectDetail } from './routeChunks'

/** Warm the project page's chunk (row hover or focus). */
export const preloadCaseStudy = () => {
    ProjectDetail.preload().catch(() => {})
}

export const canViewTransition = () =>
    typeof document !== 'undefined'
    && typeof document.startViewTransition === 'function'
    && !prefersReducedMotion()
