// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import SectionHeader from '../layout/SectionHeader'
import Reveal from '../layout/Reveal'
import Button from '../controls/Button'
import CopyButton from '../controls/CopyButton'
import { emailHref, siteStatus } from '../../data/siteStatus'

export default function HomeContact() {
    return (
        <section className="hm-section" aria-labelledby="contact">
            <Reveal><SectionHeader id="contact" label="Contact" /></Reveal>
            <Reveal className="hm-contact ds-inset" order={1}>
                <p>Based in Lucknow, Uttar Pradesh, India. Internships, freelance projects and collaborations, by email.</p>
                <div className="hm-contact__actions">
                    <Button kind="solid" href={emailHref()}>Email me</Button>
                    <CopyButton value={siteStatus.email} label={siteStatus.email} />
                </div>
            </Reveal>
        </section>
    )
}
