// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import { STATIC_HEADS } from '../lib/pageHeads'
import LegalPage, { LegalSection } from '../components/page/LegalPage'
import EmailAction from '../components/controls/EmailAction'

const SEO = staticSeo('/privacy')

const Ext = ({ href }: { href: string }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">Privacy Policy</a>
)

function Privacy() {
    useSEO({
        ...SEO,
    })

    return (
        <LegalPage head={STATIC_HEADS['/privacy']}>
            <LegalSection title="Introduction">
                <p>Welcome to my portfolio website. I respect your privacy and am committed to protecting your personal data. This privacy policy explains how I collect, use, and safeguard your information when you visit ggauravky.vercel.app.</p>
            </LegalSection>

            <LegalSection title="Information I collect">
                <h3>Information you provide</h3>
                <ul>
                    <li><strong>Email:</strong> Your address and anything else you choose to share when you email me</li>
                    <li><strong>Earlier messages and sign-ups:</strong> This site used to have a contact form and a newsletter. Both are closed. Messages and email addresses sent through them are still stored; email me to have yours deleted</li>
                </ul>
                <h3>Automatically collected information</h3>
                <ul>
                    <li><strong>Analytics data:</strong> Page views and a few actions (signing in, supporting an article, starting or finishing a checkout, with its payment reference), with the page address, referrer, browser, device type and approximate country, through Umami</li>
                    <li><strong>Technical Data:</strong> IP address, browser type, operating system, referral source</li>
                </ul>
            </LegalSection>

            <LegalSection title="How I use your information">
                <ul>
                    <li>To respond to your inquiries and communication</li>
                    <li>To improve website functionality and user experience</li>
                    <li>To analyze website traffic and usage patterns</li>
                    <li>To answer the questions you ask the site assistant</li>
                    <li>To monitor misuse, debug issues, and improve the reliability of the assistant</li>
                    <li>To consider you for potential collaboration or job opportunities</li>
                    <li>To comply with legal obligations if required</li>
                </ul>
            </LegalSection>

            <LegalSection title="Site assistant (Ask)">
                <p>The Ask assistant answers questions about my work from this site&apos;s own content. Here is what it handles and keeps.</p>
                <ul>
                    <li><strong>Anonymous visitor cookie:</strong> The first time you open or use the assistant, your browser gets a cookie named <code>chat_vid</code>. It holds a random ID, signed so it can&apos;t be forged, is not readable by page scripts (HttpOnly), and lasts 30 days. It is used to apply fair-use limits across all your chats and to keep each conversation&apos;s history available only to the browser that started it. It isn&apos;t linked to your name and isn&apos;t used for advertising.</li>
                    <li><strong>Network identifier:</strong> To limit abuse and keep the service fair on shared networks, your IP address (for IPv6, its network prefix) is turned into a keyed hash. The assistant doesn&apos;t store the raw IP address. A keyed hash can still identify a network to someone who holds the key, so treat it as pseudonymous, not anonymous.</li>
                    <li><strong>What is stored:</strong> Your questions (email addresses and phone numbers are replaced with placeholders, on a best-effort basis) and the assistant&apos;s answers, with technical details such as the sources used, response time, which AI provider answered and whether the answer was cached. If you press thumbs up or down, only that choice is saved with the answer, and pressing it again removes it. Conversations are stored in MongoDB Atlas and deleted automatically after 180 days. Usage counters expire within about a day; cached general answers within 24 hours.</li>
                    <li><strong>Unanswered questions:</strong> When the assistant can&apos;t answer, the question is also kept in a separate private list, with the page it was about, its type and the date, so I can improve the assistant. Email addresses, phone numbers and names are removed from it, on a best-effort basis. The list isn&apos;t linked to you or to the conversation, and each entry is deleted automatically after 180 days.</li>
                    <li><strong>Conversation memory:</strong> Within one conversation, the assistant reads its earlier messages to understand follow-ups, recall what you asked and summarise the conversation. &quot;New chat&quot; starts a new conversation for the assistant; it does not delete the earlier one from the server. Clearing this site&apos;s data in your browser removes the visible chat and the cookie from your browser only.</li>
                    <li><strong>AI providers:</strong> To write answers, your question, relevant excerpts of this site&apos;s content and, for follow-ups, earlier messages of the same conversation are sent to Groq and to Google&apos;s Gemini API (Google also creates search embeddings of questions).</li>
                    <li><strong>Who can see it:</strong> I can review stored conversations and usage statistics in a private admin panel, to operate the assistant, keep it secure and improve its answers.</li>
                </ul>
                <p className="lg-note">Please don&apos;t share sensitive personal information in the chat. To ask for a conversation to be deleted, email me with the approximate date and wording, since conversations aren&apos;t linked to names.</p>
            </LegalSection>

            <LegalSection title="Data security">
                <p>I implement appropriate security measures to protect your personal information:</p>
                <ul>
                    <li>Data you enter on this site is sent via secure HTTPS connection</li>
                    <li>Email addresses are never shared with third parties</li>
                    <li>Data is stored securely and accessed only when necessary</li>
                </ul>
            </LegalSection>

            <LegalSection title="Cookies & tracking">
                <p>This website uses minimal tracking technologies:</p>
                <ul>
                    <li><strong>Umami:</strong> Counts page views and actions. It sets no cookies</li>
                    <li><strong>Essential Cookies:</strong> For website functionality (e.g., remembering preferences)</li>
                </ul>
                <p>Signing in is optional. On the home page, Google&apos;s sign-in prompt may load if you are signed out; Google then sees that your browser visited this site, and I receive nothing unless you choose an account. While you sign in, a cookie that lasts 10 minutes ties the request to your browser. A session cookie then keeps you signed in for up to 7 days, or until you sign out. Neither is readable by page scripts. If you close the prompt or sign out, your browser remembers to hold it back for a while.</p>
                <p>If you add a passkey in My Activity, I store its ID, its public key, a use counter, how your device connects, whether it can sync, the name you give it and the dates it was added and last used. Your fingerprint, face or screen lock never leaves your device. While you use or add a passkey, a cookie that lasts 5 minutes ties the request to your browser, and page scripts can&apos;t read it. Your browser also remembers whether passkeys are on. Removing a passkey deletes its record here and signs out the sessions it opened; you may also need to delete it from your device&apos;s password manager.</p>
                <p>After you sign in, you get a short confirmation email. Offer emails are sent only if you tick the box on the sign-in page or turn them on in My Activity. I store that choice and when you made it, and you can turn it off there at any time.</p>
                <p>You can disable cookies through your browser settings, but some features may not work properly.</p>
            </LegalSection>

            <LegalSection title="Third-party services">
                <p>This website uses the following third-party services:</p>
                <ul>
                    <li><strong>Vercel:</strong> Website hosting, and an automatic check that you are not a bot when you ask the assistant a question (read their <Ext href="https://vercel.com/legal/privacy-policy" />)</li>
                    <li><strong>Umami:</strong> Website analytics (read their <Ext href="https://umami.is/privacy" />)</li>
                    <li><strong>Google Sign-In:</strong> Optional account sign-in. If you use it, your Google account ID, name, email, photo and language are stored (read their <Ext href="https://policies.google.com/privacy" />)</li>
                    <li><strong>MongoDB Atlas:</strong> Database storage (read their <Ext href="https://www.mongodb.com/legal/privacy-policy" />)</li>
                    <li><strong>Cloudinary:</strong> Stores the profile photo of a signed-in account (read their <Ext href="https://cloudinary.com/privacy" />)</li>
                    <li><strong>Groq:</strong> Generates answers for the site assistant (read their <Ext href="https://groq.com/privacy-policy/" />)</li>
                    <li><strong>Google Gemini API:</strong> Generates answers and search embeddings for the site assistant (read their <Ext href="https://policies.google.com/privacy" />)</li>
                </ul>
            </LegalSection>

            <LegalSection title="Your rights">
                <p>You have the right to:</p>
                <ul>
                    <li><strong>Access:</strong> Request copies of your personal data</li>
                    <li><strong>Correction:</strong> Request correction of inaccurate data</li>
                    <li><strong>Deletion:</strong> Request deletion of your personal data</li>
                    <li><strong>Object:</strong> Object to processing of your personal data</li>
                    <li><strong>Withdraw Consent:</strong> Withdraw consent at any time</li>
                </ul>
                <p>To exercise these rights, please contact me at <EmailAction /></p>
            </LegalSection>

            <LegalSection title="Changes to this policy">
                <p>I may update this privacy policy from time to time. Any changes will be posted on this page with an updated revision date. I encourage you to review this policy periodically.</p>
            </LegalSection>

            <LegalSection title="Contact me">
                <p>If you have any questions about this privacy policy or how your data is handled, please contact:</p>
                <p>
                    <strong>Gaurav Kumar Yadav</strong><br />
                    Email: <EmailAction /><br />
                    Location: Lucknow, India<br />
                    Website: <a href="https://ggauravky.vercel.app">ggauravky.vercel.app</a>
                </p>
            </LegalSection>
        </LegalPage>
    )
}

export default Privacy
