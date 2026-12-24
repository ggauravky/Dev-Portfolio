import { useId, useRef } from 'react'
import PropTypes from 'prop-types'
import { Download, X } from 'lucide-react'
import Button from '../controls/Button'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import '../controls/dialog.css'
import '../layout/reading.css'
import '../../styles/activity.css'

const Detail = ({ label, value }) => value ? (
    <div className="rd-row">
        <dt className="rd-label">{label}</dt>
        <dd className="ac-value">{value}</dd>
    </div>
) : null

Detail.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
}

Detail.defaultProps = { value: '' }

export default function PaymentDetailsDialog({ payment, onClose, onDownload, isDownloading }) {
    const titleId = useId()
    const dialogRef = useRef(null)
    const closeRef = useRef(null)

    useFocusTrap(dialogRef, Boolean(payment), {
        onEscape: onClose,
        initialFocusRef: closeRef,
    })

    if (!payment) return null
    const successful = payment.status === 'success'
    const status = String(payment.status || 'pending')

    return (
        <div className="ds-dialog-scrim" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="ds-dialog ds-dialog--wide">
                <div className="ds-dialog__head">
                    <div>
                        <p className={`ds-dialog__kicker${status === 'failed' ? ' ac-failed' : ''}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</p>
                        <h2 id={titleId}>{payment.title}</h2>
                    </div>
                    <button ref={closeRef} type="button" onClick={onClose} className="ds-icon-button ds-dialog__close" aria-label="Close payment details">
                        <X strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>
                <dl className="ds-dialog__body ac-dl">
                    <Detail label="Amount" value={Number(payment.amount) > 0 ? `INR ${Number(payment.amount).toLocaleString('en-IN')}` : ''} />
                    <Detail label="Type" value={payment.flow === 'support' ? 'Support contribution' : 'Service booking'} />
                    <Detail label="Receipt" value={payment.metadata?.receiptNumber} />
                    <Detail label="Order ID" value={payment.orderId} />
                    <Detail label="Payment ID" value={payment.paymentId} />
                    <Detail label="Transaction" value={payment.transactionId} />
                </dl>
                {successful && payment.metadata?.receiptNumber ? (
                    <div className="ds-dialog__body">
                        <Button kind="solid" icon={Download} onClick={() => onDownload(payment)} loading={isDownloading}>
                            {isDownloading ? 'Preparing receipt...' : 'Download receipt'}
                        </Button>
                    </div>
                ) : null}
            </section>
        </div>
    )
}

PaymentDetailsDialog.propTypes = {
    payment: PropTypes.shape({
        amount: PropTypes.number,
        flow: PropTypes.string,
        metadata: PropTypes.object,
        orderId: PropTypes.string,
        paymentId: PropTypes.string,
        status: PropTypes.string,
        title: PropTypes.string,
        transactionId: PropTypes.string,
    }),
    onClose: PropTypes.func.isRequired,
    onDownload: PropTypes.func.isRequired,
    isDownloading: PropTypes.bool.isRequired,
}

PaymentDetailsDialog.defaultProps = { payment: null }
