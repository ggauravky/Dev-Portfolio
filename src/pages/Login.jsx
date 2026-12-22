// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// /login (D-194): one Google button. The button asks the API for Google's URL
// and opens it; Google returns through the API to /login?status=…, and this page
// plays the result. The session itself is checked with the server, so a made-up
// status can't show anyone as signed in.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAuth from '../hooks/useAuth'
import { useReloadWhenOnline } from '../hooks/useConnection'
import useSEO from '../hooks/useSEO'
import LoginCard from '../components/auth/LoginCard'
import LoginScene from '../components/auth/LoginScene'
import { staticSeo } from '../lib/seo'
import { isGoogleAuthorizationUrl, viewFromSearch } from '../lib/loginFlow'
import { resetOneTapDismissals } from '../lib/oneTapPolicy'
import { SLOW_AFTER_MS } from '../lib/request'
import { startGoogleLogin } from '../services/auth'
import { trackEvent } from '../utils/analytics'
// Page-only CSS ships with this chunk, not the global stylesheet (D-128).
import loginCss from './Login.css?inline'
import injectStyle from '../lib/injectStyle'

injectStyle('login-css', loginCss)

const SEO = staticSeo('/login')
const SUCCESS_HOLD_MS = 1000

// Each line has a small drawn mark, in one 24px pen style.
const PERKS = [
    { text: 'No new password to remember', more: 'Google checks that it is you.', mark: 'M14.5 9.5a5 5 0 1 1-10 0a5 5 0 1 1 10 0M13 13l7.5 7.5M17 17l2.5-2.5M9.5 8.5v2' },
    { text: 'A confirmation email after you sign in', more: 'So you know when your account is used.', mark: 'M3 6h18v12.5H3ZM3 6.5l9 7 9-7' },
    { text: 'Offer emails only if you ask for them', more: 'The box stays off until you tick it.', mark: 'M4 4h16v16H4ZM8 12.5l3 3 5.5-7' },
]

function Login() {
    const navigate = useNavigate()
    const { user, ensureSession, refreshSession } = useAuth()
    const [returned] = useState(() => viewFromSearch(window.location.search))
    const [view, setView] = useState(returned)
    const [offers, setOffers] = useState(false)

    useSEO({ ...SEO })

    // The status is read once; without it, a refresh is a plain visit again.
    useEffect(() => {
        if (window.location.search) window.history.replaceState(window.history.state, '', '/login')
    }, [])

    // Ask the server who this is: after Google, and on a plain visit too, so a
    // signed-in visitor goes home.
    useEffect(() => {
        let cancelled = false
        const check = async () => {
            let current = await ensureSession()
            // One retry after Google: a slow server is not a failed sign-in.
            if (!current && !cancelled && returned === 'verifying') current = await refreshSession()
            if (!current && !cancelled && returned === 'verifying') setView('error')
        }
        void check()
        return () => { cancelled = true }
        // Once per visit: both functions change identity when the answer lands.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (!user) return undefined
        if (returned !== 'verifying') {
            navigate('/', { replace: true })
            return undefined
        }
        setView('success')
        const timer = window.setTimeout(() => {
            resetOneTapDismissals()
            void trackEvent('google_login_success', { provider: 'google' })
            toast.success(`Signed in as ${user.name}`)
            navigate('/', { replace: true })
        }, SUCCESS_HOLD_MS)
        return () => window.clearTimeout(timer)
    }, [navigate, returned, user])

    // Back from Google's page can restore this one frozen in its busy state.
    useEffect(() => {
        const onShow = (event) => { if (event.persisted) setView('idle') }
        window.addEventListener('pageshow', onShow)
        return () => window.removeEventListener('pageshow', onShow)
    }, [])

    // Back online: the visitor presses the button again, nothing signs in by itself.
    useReloadWhenOnline(view === 'offline', () => setView('restored'))

    const attemptRef = useRef(null)
    useEffect(() => () => attemptRef.current?.abort(), [])

    const signIn = async () => {
        const attempt = new AbortController()
        attemptRef.current = attempt
        setView('opening')
        const waking = window.setTimeout(() => setView('waking'), SLOW_AFTER_MS)
        try {
            const { authorizationUrl } = await startGoogleLogin({ offers }, { signal: attempt.signal })
            if (!isGoogleAuthorizationUrl(authorizationUrl)) throw new Error('Unexpected sign-in address')
            window.location.assign(authorizationUrl)
        } catch (error) {
            if (!attempt.signal.aborted) setView(error?.kind === 'offline' ? 'offline' : 'unavailable')
        } finally {
            window.clearTimeout(waking)
        }
    }

    const cancelSignIn = () => {
        attemptRef.current?.abort()
        setView('idle')
    }

    return (
        <main className="login page-wrap">
            <LoginScene />
            <section className="login-intro">
                <h1 className="login-title">
                    <span>Good to see you.</span>{' '}
                    <span>
                        Come in.
                        <svg className="login-underline" viewBox="0 0 260 18" preserveAspectRatio="none" aria-hidden="true">
                            <path pathLength="1" d="M4 11C62 4 150 3 254 7" />
                            <path pathLength="1" d="M120 15c36-4 72-5 108-3" />
                        </svg>
                    </span>
                </h1>
                <p className="login-lede">
                    Sign in once to use offers, make payments and get your receipts by email. The portfolio itself stays open to everyone.
                </p>
                <ul className="login-perks">
                    {PERKS.map(({ text, more, mark }) => (
                        <li key={text}>
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d={mark} /></svg>
                            <span>
                                {text}
                                <small>{more}</small>
                            </span>
                        </li>
                    ))}
                </ul>
            </section>
            <LoginCard view={view} offers={offers} onOffersChange={setOffers} onSignIn={signIn} onCancel={cancelSignIn} />
        </main>
    )
}

export default Login
