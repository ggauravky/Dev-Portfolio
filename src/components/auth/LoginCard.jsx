// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The arch card on /login (D-194, D-195): the gateway (LoginGate), the text and
// the button, standing on two steps. The state itself is announced through the
// status line; everything drawn around it is decoration.

import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { ARCH_PATH } from '../../lib/arch'
import { LOGIN_VIEWS, STEPS } from '../../lib/loginFlow'
import LoginGate from './LoginGate'

const GOOGLE_COLOURS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853']

function GoogleMark() {
    return (
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
    )
}

function LoginCard({ view, offers, onOffersChange, onSignIn }) {
    const { look, done, bad, title, text, button, note } = LOGIN_VIEWS[view]
    const locked = look === 'busy' || look === 'done'

    return (
        <section className="login-card" data-look={look || undefined} aria-label="Sign in with Google" aria-busy={look === 'busy' || undefined}>
            {/* The same arch twice more behind the card, like a gate seen through a gate. */}
            <svg className="login-echo" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
                <path d={ARCH_PATH} />
                <path d={ARCH_PATH} />
            </svg>

            <p className="login-note" aria-hidden="true">
                {note.map((line) => <span key={line}>{line}</span>)}
                <svg viewBox="0 0 44 34"><path pathLength="1" d="M38 3C36 18 24 27 7 28M15 21l-9 7 10 5" /></svg>
            </p>

            <LoginGate look={look} />

            <div className="login-body">
                <h2 className="login-heading"><span key={title}>{title}</span></h2>
                <p className="login-text" role="status"><span key={text}>{text}</span></p>

                <div className="login-google">
                    <svg className="login-google__ring" aria-hidden="true">
                        {GOOGLE_COLOURS.map((colour, i) => (
                            <rect key={colour} pathLength="100" stroke={colour} style={{ '--from': -25 * i }} />
                        ))}
                    </svg>
                    {/* aria-disabled, not disabled: the button keeps keyboard focus. */}
                    <button
                        type="button"
                        className="login-google__button"
                        aria-disabled={locked || undefined}
                        onClick={locked ? undefined : onSignIn}
                    >
                        {look === 'busy' ? <span className="login-google__spinner" aria-hidden="true" /> : <GoogleMark />}
                        <span>{button}</span>
                        <svg className="login-google__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
                    </button>
                </div>

                <ol className="login-steps" aria-hidden="true">
                    {STEPS.map((step, i) => (
                        <li key={step} data-state={i < done ? 'on' : i === bad ? 'bad' : look === 'busy' && i === done ? 'now' : undefined}>{step}</li>
                    ))}
                </ol>

                <label className="login-offers">
                    <input type="checkbox" checked={offers} disabled={locked} onChange={(event) => onOffersChange(event.target.checked)} />
                    <span>Email me offers. You can stop them any time in My Activity.</span>
                </label>
                <p className="login-fine">
                    I only use your name, email and photo. Read the <Link to="/privacy">privacy policy</Link>.
                </p>
            </div>
            <div className="login-sill" aria-hidden="true"><i /><i /></div>
        </section>
    )
}

LoginCard.propTypes = {
    view: PropTypes.oneOf(Object.keys(LOGIN_VIEWS)).isRequired,
    offers: PropTypes.bool.isRequired,
    onOffersChange: PropTypes.func.isRequired,
    onSignIn: PropTypes.func.isRequired,
}

export default LoginCard
