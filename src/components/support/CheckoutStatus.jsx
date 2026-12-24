// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The message and the wait note of the two checkout forms (D-198). `stage` is
// '' | 'starting' | 'paying' | 'confirming'. Only 'starting' can be cancelled:
// nothing has been paid yet, and the checkout key makes a new try safe.

import PropTypes from 'prop-types'
import TextLink from '../controls/TextLink'
import '../controls/field.css'
import { useSlow } from '../../hooks/useConnection'

export const PENDING_MESSAGE = 'Your payment is still being confirmed. Please don’t pay again. It will show in My Activity shortly.'

const SLOW = {
    starting: 'The server is taking longer than usual. It may be waking up, which can take up to a minute. Nothing has been charged.',
    confirming: 'Confirming your payment is taking longer than usual. Please keep this page open and don’t pay again.',
}

export function CheckoutMessage({ message }) {
    if (!message) return null
    return (
        <p className="ds-form__message" role="status">
            {message}
            {message === PENDING_MESSAGE ? <> <TextLink href="/my-activity?tab=payments">Open My Activity</TextLink></> : null}
        </p>
    )
}

CheckoutMessage.propTypes = { message: PropTypes.string }

export function CheckoutWait({ stage, onCancel }) {
    const slow = useSlow(stage === 'starting' || stage === 'confirming')
    return (
        <div className="ds-form__status">
            <p role="status">{slow ? SLOW[stage] : ''}</p>
            {slow && stage === 'starting' ? (
                <button type="button" className="ds-text-link" onClick={onCancel}>Cancel</button>
            ) : null}
        </div>
    )
}

CheckoutWait.propTypes = { stage: PropTypes.string.isRequired, onCancel: PropTypes.func.isRequired }
