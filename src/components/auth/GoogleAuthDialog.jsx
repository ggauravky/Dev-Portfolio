import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { X } from 'lucide-react'
import GoogleSignInButton from './GoogleSignInButton'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import '../controls/dialog.css'
import './GoogleAuthDialog.css'

const dialogCopy = {
    activity: 'Sign in to securely view your bookings, receipts, and account activity.',
    checkout: 'Sign in to securely continue with your booking and keep its receipt linked to you. Payment details stay inside Razorpay Checkout.',
    'blog-support': 'Sign in to support this article and keep the activity linked to your account. Payment details stay inside Razorpay Checkout.',
    navbar: 'Sign in to securely continue with bookings, receipts, and your activity.',
}

function GoogleAuthDialog({ attemptKey, checking, error, isAuthenticating, isOpen, onClose, onCredential, openerElement, reason, successMessage }) {
    const dialogRef = useRef(null)
    const closeButtonRef = useRef(null)

    useFocusTrap(dialogRef, isOpen, {
        onEscape: onClose,
        initialFocusRef: closeButtonRef,
        returnFocusTo: openerElement,
    })

    useEffect(() => {
        if (!isOpen) return undefined
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => { document.body.style.overflow = previousOverflow }
    }, [isOpen])

    if (!isOpen) return null

    return (
        <div
            className="ds-dialog-scrim"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="google-auth-title"
                aria-describedby="google-auth-description"
                aria-busy={isAuthenticating}
                className="ds-dialog"
            >
                <div className="ds-dialog__head">
                    <h2 id="google-auth-title">Sign in</h2>
                    <button ref={closeButtonRef} type="button" onClick={onClose} className="ds-icon-button ds-dialog__close" aria-label="Close sign-in dialog">
                        <X strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>
                <p id="google-auth-description" className="ds-dialog__text">
                    {dialogCopy[reason] || dialogCopy.navbar}
                </p>

                <div className="ds-dialog__body">
                    <GoogleSignInButton
                        attemptKey={attemptKey}
                        checking={checking}
                        error={error}
                        isAuthenticating={isAuthenticating}
                        onCancel={onClose}
                        onCredential={onCredential}
                        successMessage={successMessage}
                    />
                </div>

                <p className="ds-dialog__text">
                    New here? Continuing with Google creates your account. Google shares your
                    name, email and photo with this site. {/* Outside the router, so a plain link. */}
                    <a href="/privacy" className="ds-text-link">Privacy policy</a>
                </p>
            </section>
        </div>
    )
}

GoogleAuthDialog.propTypes = {
    attemptKey: PropTypes.number,
    checking: PropTypes.bool,
    error: PropTypes.string,
    isAuthenticating: PropTypes.bool.isRequired,
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onCredential: PropTypes.func.isRequired,
    openerElement: PropTypes.shape({ focus: PropTypes.func }),
    reason: PropTypes.string,
    successMessage: PropTypes.string,
}

export default GoogleAuthDialog
