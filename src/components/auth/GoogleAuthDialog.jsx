import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { X } from 'lucide-react'
import GoogleSignInButton from './GoogleSignInButton'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import '../controls/dialog.css'
import './GoogleAuthDialog.css'

const COPY = {
    booking: { title: 'Sign in to book', text: 'So your booking and receipt stay linked to you.' },
    'booking-again': { title: 'Sign in to book', text: 'Your sign-in ended. Sign in again to continue; what you typed is still here.' },
    support: { title: 'Sign in to support my work', text: 'So your payment and receipt stay linked to you.' },
    'blog-support': { title: 'Sign in', text: 'So your support for this article is linked to your account.' },
    activity: { title: 'Sign in', text: 'To see your bookings, receipts and account activity.' },
    navbar: { title: 'Sign in', text: 'To keep your bookings, receipts and activity in one place.' },
}

function GoogleAuthDialog({ attemptKey, checking, error, isAuthenticating, isOpen, onClose, onCredential, openerElement, reason, service, successMessage }) {
    const dialogRef = useRef(null)
    const closeButtonRef = useRef(null)
    const historyPushed = useRef(false)
    const { title, text } = COPY[reason] || COPY.navbar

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

    // Browser Back closes the popup instead of leaving the page behind it.
    useEffect(() => {
        if (!isOpen) {
            if (historyPushed.current && window.history.state?.gkyAuth) window.history.back()
            historyPushed.current = false
            return undefined
        }
        if (!historyPushed.current) {
            window.history.pushState({ ...(window.history.state || {}), gkyAuth: true }, '')
            historyPushed.current = true
        }
        const onPop = () => {
            historyPushed.current = false
            onClose()
        }
        window.addEventListener('popstate', onPop)
        return () => window.removeEventListener('popstate', onPop)
    }, [isOpen, onClose])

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
                    <h2 id="google-auth-title">{title}</h2>
                    <button ref={closeButtonRef} type="button" onClick={onClose} className="ds-icon-button ds-dialog__close" aria-label="Close sign-in dialog">
                        <X strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>
                {service ? <p className="auth-service">{service.title} <span>{service.price}</span></p> : null}
                <p id="google-auth-description" className="ds-dialog__text">{text}</p>

                <div className="auth-body">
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

                <p className="auth-privacy">
                    New here? This creates your account. Google shares only your name, email and photo.{' '}
                    {/* A new tab, so nothing typed on the page is lost. */}
                    <a href="/privacy" target="_blank" rel="noopener" className="ds-text-link">Privacy policy<span className="sr-only"> (opens in a new tab)</span></a>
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
    service: PropTypes.shape({ title: PropTypes.string.isRequired, price: PropTypes.string.isRequired }),
    successMessage: PropTypes.string,
}

export default GoogleAuthDialog
