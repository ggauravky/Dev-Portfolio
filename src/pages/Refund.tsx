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
import { REFUND_POLICY } from '../data/bookingHelp'

const SEO = staticSeo('/refund')

function Refund() {
    useSEO({
        ...SEO,
    })

    return (
        <LegalPage head={STATIC_HEADS['/refund']}>
            <LegalSection title="Service delivery">
                <p>{REFUND_POLICY.delivery}</p>
            </LegalSection>

            <LegalSection title="Refund eligibility">
                <ul>
                    {REFUND_POLICY.eligible.map((rule) => <li key={rule}>{rule}</li>)}
                </ul>
            </LegalSection>

            <LegalSection title="Non-refundable cases">
                <ul>
                    {REFUND_POLICY.notRefundable.map((rule) => <li key={rule}>{rule}</li>)}
                </ul>
            </LegalSection>

            <LegalSection title="How to request a refund">
                <p>{REFUND_POLICY.request}</p>
                <p>
                    Email: <EmailAction /><br />
                    Subject: {REFUND_POLICY.subject}
                </p>
            </LegalSection>

            <LegalSection title="Payment security note">
                <p>{REFUND_POLICY.security}</p>
            </LegalSection>
        </LegalPage>
    )
}

export default Refund
