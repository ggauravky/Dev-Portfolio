// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The parts of /booknow around its form (D-242): the three steps, the wait while
// the session is checked, and the sign-in step with Google's button on the page.

import { useEffect } from 'react'
import PropTypes from 'prop-types'
import { Check } from 'lucide-react'
import GoogleSignInButton from '../auth/GoogleSignInButton'
import Button from '../controls/Button'
import TextLink from '../controls/TextLink'
import { useAuthContext } from '../../context/AuthContext'
import { useSlow } from '../../hooks/useConnection'
import { BOOKING_STAGES, SIGN_IN_REASON } from '../../data/bookingHelp'

/** `current` is 1 to 3, or 0 while we don't know yet. */
export function BookingSteps({ current }) {
    return (
        <ol className="ck-steps" aria-label="Booking steps">
            {BOOKING_STAGES.map((name, i) => {
                const done = i + 1 < current
                return (
                    <li key={name} data-state={done ? 'done' : i + 1 === current ? 'now' : undefined} aria-current={i + 1 === current ? 'step' : undefined}>
                        {done ? <Check aria-hidden="true" /> : <span aria-hidden="true">{i + 1}</span>}
                        {name}
                        {done ? <span className="sr-only"> (done)</span> : null}
                    </li>
                )
            })}
        </ol>
    )
}
BookingSteps.propTypes = { current: PropTypes.number.isRequired }

/** Shown until the server has said who this is, so no step can flash by. */
export function SessionWait() {
    const slow = useSlow(true)
    return (
        <div className="ck-wait" role="status">
            <p className="ck-wait__line"><span className="auth-stage__spinner ds-spinner" aria-hidden="true" /> Checking your sign-in…</p>
            {slow ? <p className="rd-note">The server is taking longer than usual. It may be waking up, which can take up to a minute.</p> : null}
        </div>
    )
}

/** The server gave no answer to a browser that has signed in before. */
export function SessionUnknown({ onRetry }) {
    return (
        <div className="ck-wait">
            <p role="alert">We couldn’t check your sign-in, because the server didn’t answer.</p>
            <div><Button onClick={onRetry}>Try again</Button></div>
        </div>
    )
}
SessionUnknown.propTypes = { onRetry: PropTypes.func.isRequired }

export function SignInStep({ busy, headingRef, notice }) {
    const { authAttempt, authError, handleGoogleCredential, isAuthenticating, setInlineSignIn } = useAuthContext()

    // While this is on screen, its status line replaces the toasts.
    useEffect(() => {
        setInlineSignIn(true)
        return () => setInlineSignIn(false)
    }, [setInlineSignIn])

    return (
        <div className="ck-step">
            <h3 ref={headingRef} tabIndex={-1}>Step 1 of 3: Sign in</h3>
            {notice ? <p className="ds-form__message" role="status">{notice}</p> : null}
            <p className="ck-summary">{SIGN_IN_REASON}</p>
            <GoogleSignInButton
                attemptKey={authAttempt}
                checking={busy}
                error={authError}
                isAuthenticating={isAuthenticating}
                onCredential={handleGoogleCredential}
            />
            <p className="ck-fine">
                New here? This creates your account. Google shares only your name, email and photo.{' '}
                <TextLink href="/privacy">Privacy policy</TextLink>
            </p>
        </div>
    )
}
SignInStep.propTypes = {
    busy: PropTypes.bool.isRequired,
    headingRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
    notice: PropTypes.string.isRequired,
}
