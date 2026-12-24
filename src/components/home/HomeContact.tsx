// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import EmailAction from '../controls/EmailAction'

export default function HomeContact() {
    return (
        <section className="hm-section" aria-labelledby="contact">
            <Reveal><SectionHeader id="contact" label="Contact" /></Reveal>
            <Reveal className="hm-contact ds-inset" order={1}>
                <p>Based in Lucknow, Uttar Pradesh, India. Internships, freelance projects and collaborations, by email.</p>
                <div className="hm-contact__actions">
                    <EmailAction variant="button" solid label="Email me" />
                </div>
            </Reveal>
        </section>
    )
}
