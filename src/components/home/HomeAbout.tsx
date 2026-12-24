// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'

export default function HomeAbout() {
    return (
        <section className="hm-section" aria-labelledby="about">
            <Reveal>
                <SectionHeader id="about" label="About" link={{ label: 'More about me', href: '/about' }} />
                <div className="hm-about ds-inset">
                    <p>I’m a BCA student at BBD University (BBDU), Lucknow, working towards AI/ML and web development by solving real problems with practical, user-first software.</p>
                    <p>I build beginner machine learning projects, data science foundations and production web interfaces with React, Node.js and the MERN stack, with Python on the ML side.</p>
                </div>
            </Reveal>
        </section>
    )
}
