// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Home, in the order of docs/redesign/04-home-sections.md. HomeTop is also the
// static first paint. The sections below it mount in short steps after it, so no
// single step holds up the first tap on a phone (D-234).

import { Fragment, startTransition, useEffect, useState } from 'react'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import HomeTop from '../components/home/HomeTop'
import HomeJourney from '../components/home/HomeJourney'
import HomeNotebook from '../components/home/HomeNotebook'
import HomeSkills from '../components/home/HomeSkills'
import HomeActivity from '../components/home/HomeActivity'
import HomeContact from '../components/home/HomeContact'
import GoogleOneTap from '../components/auth/GoogleOneTap'

const SEO = staticSeo('/')

// Below the first screens, in page order: one group at a time.
const LOWER = [
    <Fragment key="path"><HomeJourney /><HomeNotebook /></Fragment>,
    <HomeSkills key="skills" />,
    <HomeActivity key="activity" />,
    <HomeContact key="contact" />,
]

function LowerSections() {
    const [shown, setShown] = useState(0)
    useEffect(() => {
        if (shown === LOWER.length) return undefined
        const timer = setTimeout(() => startTransition(() => setShown(shown + 1)), 0)
        return () => clearTimeout(timer)
    }, [shown])
    return LOWER.slice(0, shown)
}

function Home() {
    useSEO({
        ...SEO,
    })

    return (
        <main className="home">
            <HomeTop>
                <LowerSections />
            </HomeTop>
            <GoogleOneTap />
        </main>
    )
}

export default Home
