// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { STATIC_HEADS } from '../lib/pageHeads'
import LegalPage, { LegalSection } from '../components/page/LegalPage'
import CopyEmail from '../components/controls/CopyEmail'

const SEO = staticSeo('/terms')

function Terms() {
    useSEO({
        ...SEO,
    })

    return (
        <LegalPage head={STATIC_HEADS['/terms']}>
            <LegalSection title="Agreement to terms">
                <p>By accessing and using this portfolio website (ggauravky.vercel.app), you accept and agree to be bound by the terms and conditions outlined in this agreement. If you disagree with any part of these terms, please do not use this website.</p>
            </LegalSection>

            <LegalSection title="Use of website">
                <p>This website is a personal portfolio showcasing my work, skills, and projects as a developer. You may:</p>
                <ul>
                    <li>View and browse content for personal and professional purposes</li>
                    <li>Contact me by email for legitimate inquiries</li>
                    <li>Share links to this website with others</li>
                    <li>View my projects and code examples for learning purposes</li>
                </ul>
            </LegalSection>

            <LegalSection title="Site assistant (Ask)">
                <p>The Ask assistant answers questions about my work with the help of AI providers. By using it you agree that:</p>
                <ul>
                    <li>Your questions and its answers are stored and processed as the <a href="/privacy">privacy policy</a> describes.</li>
                    <li>Its answers can be wrong. The pages of this site are the reference, and a price or refund is only what the service and refund pages say.</li>
                    <li>You should not enter confidential, sensitive or legally restricted information.</li>
                </ul>
            </LegalSection>

            <LegalSection title="Prohibited activities">
                <p>You may not:</p>
                <ul>
                    <li>Copy, reproduce, or redistribute content without permission</li>
                    <li>Use automated tools (bots, scrapers) to access or collect data</li>
                    <li>Attempt to gain unauthorized access to any part of the website</li>
                    <li>Interfere with or disrupt the website&rsquo;s functionality</li>
                    <li>Use my contact details for spam, harassment, or malicious purposes</li>
                    <li>Claim my work, projects, or code as your own</li>
                    <li>Use website content for commercial purposes without explicit permission</li>
                </ul>
            </LegalSection>

            <LegalSection title="Intellectual property rights">
                <p>All content on this website, including but not limited to:</p>
                <ul>
                    <li>Text, graphics, images, and visual content</li>
                    <li>Code, projects, and technical implementations</li>
                    <li>Design, layout, and user interface elements</li>
                    <li>Logos, branding, and personal identity</li>
                </ul>
                <p>…are the intellectual property of Gaurav Kumar Yadav and are protected by copyright laws. Unauthorized use, reproduction, or distribution is strictly prohibited.</p>
            </LegalSection>

            <LegalSection title="Third-party links & content">
                <p>This website may contain links to external websites and third-party services (GitHub, LinkedIn, etc.). I am not responsible for:</p>
                <ul>
                    <li>Content, accuracy, or availability of external sites</li>
                    <li>Privacy practices of third-party services</li>
                    <li>Any damages arising from your use of external links</li>
                </ul>
                <p>You access third-party links at your own risk.</p>
            </LegalSection>

            <LegalSection title="Disclaimer of warranties">
                <p>This website is provided &ldquo;as is&rdquo; without warranties of any kind, either express or implied. I do not guarantee:</p>
                <ul>
                    <li>Uninterrupted or error-free operation of the website</li>
                    <li>Accuracy, completeness, or reliability of content</li>
                    <li>Fitness for any particular purpose</li>
                    <li>Security of data transmission</li>
                </ul>
            </LegalSection>

            <LegalSection title="Limitation of liability">
                <p>To the fullest extent permitted by law, I shall not be liable for any:</p>
                <ul>
                    <li>Direct, indirect, incidental, or consequential damages</li>
                    <li>Loss of profits, data, or business opportunities</li>
                    <li>Damages resulting from use or inability to use this website</li>
                    <li>Errors, viruses, or security breaches</li>
                </ul>
            </LegalSection>

            <LegalSection title="Professional services & hiring">
                <p>If you contact me for freelance work, internships, or job opportunities:</p>
                <ul>
                    <li>Any agreement must be formalized in writing</li>
                    <li>Project terms, deliverables, and payment will be discussed separately</li>
                    <li>This website&rsquo;s terms do not constitute a work agreement</li>
                    <li>I reserve the right to accept or decline any opportunity</li>
                </ul>
            </LegalSection>

            <LegalSection title="Changes to terms">
                <p>I reserve the right to modify these terms at any time. Any changes will be posted on this page with an updated revision date. Your continued use of the website after changes constitutes acceptance of the modified terms.</p>
            </LegalSection>

            <LegalSection title="Governing law">
                <p>These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Lucknow, Uttar Pradesh, India.</p>
            </LegalSection>

            <LegalSection title="Contact & questions">
                <p>If you have any questions about these terms, please contact:</p>
                <p>
                    <strong>Gaurav Kumar Yadav</strong><br />
                    Email: <CopyEmail reveal /><br />
                    Location: Lucknow, Uttar Pradesh, India<br />
                    Website: <a href="https://ggauravky.vercel.app">ggauravky.vercel.app</a>
                </p>
                <p className="lg-note">By using this website, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.</p>
            </LegalSection>
        </LegalPage>
    )
}

export default Terms
