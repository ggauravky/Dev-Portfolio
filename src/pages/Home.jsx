// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Home, in the order of docs/redesign/04-home-sections.md. HomeTop is also the
// static first paint; the sections below it need JavaScript only to appear.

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

function Home() {
    useSEO({
        ...SEO,
    })

    return (
        <main className="home">
            <HomeTop>
                <HomeJourney />
                <HomeNotebook />
                <HomeSkills />
                <HomeActivity />
                <HomeContact />
            </HomeTop>
            <GoogleOneTap />
        </main>
    )
}

export default Home
