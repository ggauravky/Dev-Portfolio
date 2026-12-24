// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'

export default function HomeAbout() {
    return (
        <section className="hm-section" aria-labelledby="about">
            <Reveal>
                <SectionHeader id="about" label="About" link={{ label: 'More about me', href: '/about' }} />
                <div className="hm-about ds-inset">
                    <p>I like taking an idea all the way to a working product: the interface, the API, the database and the deployment. I build machine learning projects in Python and web apps with React, Node.js and MongoDB, and I bring the two together where AI makes the work easier.</p>
                    <p>I learn by building. I study the basics, use them in a real project, test it, fix what breaks and publish the result. I’m now working on data structures, system design and applied AI, alongside a minor in AI and data science.</p>
                </div>
            </Reveal>
        </section>
    )
}
