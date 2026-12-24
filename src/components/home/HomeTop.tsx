// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import HomeHero from './HomeHero'
import HomeAbout from './HomeAbout'
import type { ReactNode } from 'react'
import SelectedWork from './SelectedWork'
import HomeActivity from './HomeActivity'
import HomeServices from './HomeServices'
import '../layout/layout.css'
import './home.css'

/**
 * The top of Home, with the rest passed in. The build renders the top alone into the
 * static shell in index.html (scripts/home-shell.js), so its first render may
 * not depend on the time, the browser or the visitor.
 */
export default function HomeTop({ children }: { children?: ReactNode }) {
    return (
        <div className="ds-page ds-page--column">
            <HomeHero />
            <HomeAbout />
            <HomeActivity />
            <SelectedWork />
            <HomeServices />
            {children}
        </div>
    )
}
