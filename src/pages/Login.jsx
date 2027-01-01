// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// /login (D-194): one Google button. The button asks the API for Google's URL
// and opens it; Google returns through the API to /login?status=…, and this page
// plays the result. The session itself is checked with the server, so a made-up
// status can't show anyone as signed in. A saved passkey signs in here too (D-256).

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAuth from '../hooks/useAuth'
import { useReloadWhenOnline } from '../hooks/useConnection'
import useSEO from '../hooks/useSEO'
import LoginCard from '../components/auth/LoginCard'
import { staticSeo } from '../lib/seo'
import { isGoogleAuthorizationUrl, viewFromSearch } from '../lib/loginFlow'
import { resetOneTapDismissals } from '../lib/oneTapPolicy'
import { createRequestHolder, runPasskeyTap } from '../lib/passkeyFlow'
import { SLOW_AFTER_MS } from '../lib/request'
import { startGoogleLogin } from '../services/auth'
import { askForPasskey, canUsePasskeys, fetchPasskeyRequest, passkeysAreOn, passkeysWereOn, verifyPasskeySignIn } from '../services/passkeys'
import { trackEvent } from '../utils/analytics'
import './Login.css'

const SEO = staticSeo('/login')
const SUCCESS_HOLD_MS = 1000

// Each line has a small drawn mark, in one 24px pen style.
const PERKS = [
    { text: 'No new password to remember', more: 'Google checks that it is you.' },
    { text: 'A confirmation email after you sign in', more: 'So you know when your account is used.' },
    { text: 'Offer emails only if you ask for them', more: 'The box stays off until you tick it.' },
]

function Login() {
    const navigate = useNavigate()
    const { user, ensureSession, refreshSession, updateProfile } = useAuth()
    const [returned] = useState(() => viewFromSearch(window.location.search))
    const [view, setView] = useState(returned)
    const [offers, setOffers] = useState(false)
    const [showPasskey, setShowPasskey] = useState(false)
    const [holder] = useState(() => createRequestHolder(fetchPasskeyRequest))
    const usedPasskeyRef = useRef(false)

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
        if (returned !== 'verifying' && !usedPasskeyRef.current) {
            navigate('/', { replace: true })
            return undefined
        }
        setView('success')
        const timer = window.setTimeout(() => {
            resetOneTapDismissals()
            if (!usedPasskeyRef.current) void trackEvent('google_login_success', { provider: 'google' })
            toast.success(`Signed in as ${user.name}`)
            navigate('/', { replace: true })
        }, SUCCESS_HOLD_MS)
        return () => window.clearTimeout(timer)
    }, [navigate, returned, user])

    // Leaving the page ends the attempt and closes the browser's passkey dialog.
    const attemptRef = useRef(null)
    useEffect(() => () => attemptRef.current?.abort(), [])

    // The passkey button needs a browser that can and a server that offers it. Its
    // request is fetched now, so the dialog opens on the tap itself.
    useEffect(() => {
        let gone = false
        const offer = async () => {
            if (!(await canUsePasskeys()) || gone) return
            if (passkeysWereOn()) {
                setShowPasskey(true)
                holder.prepare()
            }
            const on = await passkeysAreOn()
            if (gone) return
            setShowPasskey(on)
            if (on) holder.prepare()
        }
        void offer()
        return () => { gone = true }
    }, [holder])

    // Back from Google's page can restore this one frozen in its busy state.
    useEffect(() => {
        const onShow = (event) => {
            if (!event.persisted) return
            attemptRef.current?.abort()
            attemptRef.current = null
            setView('idle')
        }
        window.addEventListener('pageshow', onShow)
        return () => window.removeEventListener('pageshow', onShow)
    }, [])

    // Back online: the visitor presses the button again, nothing signs in by itself.
    useReloadWhenOnline(view === 'offline', () => setView('restored'))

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
            if (attemptRef.current === attempt) attemptRef.current = null
        }
    }

    // The server sets the session; then, as after Google, the page asks who this is.
    const verifyPasskey = async (credential) => {
        await verifyPasskeySignIn(credential)
        void trackEvent('passkey_login_success', { provider: 'passkey' })
        const signedIn = await refreshSession()
        // Google's sign-in carries the offers box along; a passkey can't.
        if (signedIn && offers) {
            updateProfile({ offersOptIn: true }).catch(() => {
                toast.error('Offer emails could not be turned on. You can do it in My Activity.')
            })
        }
        return signedIn
    }

    const signInByPasskey = async () => {
        if (attemptRef.current) return // a second click before the button locks
        const attempt = new AbortController()
        const { signal } = attempt
        attemptRef.current = attempt
        usedPasskeyRef.current = true
        try {
            await runPasskeyTap({
                holder,
                signal,
                show: (next) => setView(next),
                prompt: (options) => askForPasskey(options, signal),
                send: verifyPasskey,
                didItWork: () => refreshSession(),
            })
        } finally {
            if (attemptRef.current === attempt) attemptRef.current = null
        }
    }

    const cancelSignIn = () => {
        attemptRef.current?.abort()
        attemptRef.current = null
        setView('idle')
    }

    return (
        <main className="login">
            <section>
                <h1>Good to see you. Come&nbsp;in.</h1>
                <p className="login-lede">
                    Sign in once to use offers, make payments and get your receipts by email. The portfolio itself stays open to everyone.
                </p>
                <ul className="login-perks">
                    {PERKS.map(({ text, more }) => (
                        <li key={text}>
                            {text}
                            <small>{more}</small>
                        </li>
                    ))}
                </ul>
            </section>
            <LoginCard
                view={view}
                offers={offers}
                showPasskey={showPasskey}
                onOffersChange={setOffers}
                onSignIn={signIn}
                onPasskey={signInByPasskey}
                onCancel={cancelSignIn}
            />
        </main>
    )
}

export default Login
