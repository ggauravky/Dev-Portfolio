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
import { REFUND_RULE } from '../data/servicesData'

const SEO = staticSeo('/refund')

function Refund() {
    useSEO({
        ...SEO,
    })

    return (
        <LegalPage head={STATIC_HEADS['/refund']}>
            <LegalSection title="Service delivery">
                <p>Most services are delivered digitally via email, call, or direct support sessions. Development work timelines are shared before work starts.</p>
            </LegalSection>

            <LegalSection title="Refund eligibility">
                <ul>
                    <li>{REFUND_RULE}</li>
                    <li>Partial refund may be considered for development services based on completed scope.</li>
                    <li>No refund after full service delivery (for example, completed mentoring/review session).</li>
                </ul>
            </LegalSection>

            <LegalSection title="Non-refundable cases">
                <ul>
                    <li>Missed sessions without prior notice.</li>
                    <li>Change of mind after successful completion.</li>
                    <li>Delays caused by missing information from the client side.</li>
                </ul>
            </LegalSection>

            <LegalSection title="How to request a refund">
                <p>If I do not deliver, you can ask at any time. For any other refund, send the request within 3 days of payment. Include your payment ID and issue summary.</p>
                <p>
                    Email: <CopyEmail reveal /><br />
                    Subject: Refund Request - Payment ID
                </p>
            </LegalSection>

            <LegalSection title="Payment security note">
                <p>Payments use Razorpay Standard Checkout. No card number, CVV, UPI PIN, or bank credential is stored on this website.</p>
            </LegalSection>
        </LegalPage>
    )
}

export default Refund
