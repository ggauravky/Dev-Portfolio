import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import GoogleAuthDialog from '../components/auth/GoogleAuthDialog'
import {
    fetchCurrentSession,
    deleteAuthAvatar,
    logoutSession,
    signInWithGoogleCredential,
    updateAuthProfile,
    uploadAuthAvatar,
} from '../services/auth'
import { disableGoogleAutoSelect } from '../services/googleIdentity'
import { trackEvent } from '../utils/analytics'
import { useReloadWhenOnline } from '../hooks/useConnection'
import { pauseOneTapAfterLogout, resetOneTapDismissals } from '../lib/oneTapPolicy'
import { warmBackend } from '../lib/backendWarmup'
import { COLD_START_MS } from '../lib/request'
import { hasSessionHint, setSessionHint } from '../utils/sessionHint'

const BACKGROUND_TIMEOUT_MS = 3500
const BACKGROUND_RETRY_MS = 8000
const CHECK_DIALOG_AFTER_MS = 400 // a warm server answers sooner, so nothing flashes
const SUCCESS_HOLD_MS = 900 // long enough to read the confirmation in the dialog
const ONE_TAP_TOAST = { id: 'google-one-tap' }

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [isLoading, setIsLoading] = useState(false)
    const [authDialog, setAuthDialog] = useState({
        isOpen: false,
        checking: false,
        reason: 'navbar',
        service: null,
        openerElement: null,
    })
    const [authDialogError, setAuthDialogError] = useState('')
    const [isAuthenticating, setIsAuthenticating] = useState(false)
    const [authSuccessMessage, setAuthSuccessMessage] = useState('')
    const [authAttempt, setAuthAttempt] = useState(0)
    const activeRequestControllerRef = useRef(null)
    const dialogOpenRef = useRef(false)
    const inlineSignInRef = useRef(false) // a page is showing its own button and status line
    const authenticationInFlightRef = useRef(false)
    const onAuthSuccessRef = useRef(null)

    const replaceActiveRequestController = useCallback(() => {
        activeRequestControllerRef.current?.abort()
        const controller = new AbortController()
        activeRequestControllerRef.current = controller
        return controller
    }, [])

    // D-123: /api/auth/me is not on the first-paint path. Pages render logged-out
    // and upgrade on success. Gated pages ask for the check (useAuth({ requireSession })),
    // everything else only checks at idle time when this browser has signed in before.
    const [sessionResolved, setSessionResolved] = useState(false)
    // The last check got no answer from a browser that has signed in before:
    // "we don't know", which is not "signed out".
    const [sessionUnknown, setSessionUnknown] = useState(false)
    const sessionPromiseRef = useRef(null)

    const refreshSession = useCallback(async ({ timeoutMs, background = false } = {}) => {
        const controller = replaceActiveRequestController()
        // Someone who has signed in before is worth waiting a cold start for;
        // giving up early would show them as signed out.
        const deadline = timeoutMs || (hasSessionHint() ? COLD_START_MS : undefined)
        if (!background) setIsLoading(true)
        let definitive = false

        try {
            const data = await fetchCurrentSession({ signal: controller.signal, timeoutMs: deadline })
            if (activeRequestControllerRef.current !== controller) return null

            const nextUser = data.user || null
            definitive = true
            setUser(nextUser)
            setSessionHint(Boolean(nextUser))
            return nextUser
        } catch (error) {
            if (error?.name !== 'AbortError' && activeRequestControllerRef.current === controller) {
                // A 401/403 is a real answer; a timeout or cold backend is not.
                if (error?.status === 401 || error?.status === 403) {
                    definitive = true
                    setUser(null)
                    setSessionHint(false)
                }
            }
            return null
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
                // A foreground check always resolves, so gated pages never hang.
                if (definitive || !background) {
                    setSessionResolved(true)
                    setSessionUnknown(!definitive && hasSessionHint())
                }
                setIsLoading(false)
            }
        }
    }, [replaceActiveRequestController])

    // One Tap may only start once the server has said nobody is signed in. A
    // timeout or an error is not that answer.
    const confirmSignedOut = useCallback(async () => {
        if (user || authenticationInFlightRef.current || activeRequestControllerRef.current) return false
        try {
            const data = await fetchCurrentSession()
            if (authenticationInFlightRef.current) return false
            if (data.user) {
                setUser(data.user)
                setSessionHint(true)
            }
            setSessionResolved(true)
            return !data.user
        } catch {
            return false
        }
    }, [user])

    // One shared foreground check for gated pages and the auth dialog.
    const ensureSession = useCallback(() => {
        if (sessionResolved) return Promise.resolve(user)
        if (!sessionPromiseRef.current) {
            sessionPromiseRef.current = refreshSession().finally(() => {
                sessionPromiseRef.current = null
            })
        }
        return sessionPromiseRef.current
    }, [refreshSession, sessionResolved, user])

    // Idle background check, only for browsers that signed in before.
    useEffect(() => {
        if (!hasSessionHint()) return undefined
        let cancelled = false
        let retryTimer = 0
        const run = async (attempt) => {
            if (cancelled || sessionPromiseRef.current || authenticationInFlightRef.current) return
            const nextUser = await refreshSession({
                timeoutMs: attempt ? undefined : BACKGROUND_TIMEOUT_MS,
                background: !attempt, // the second answer, or its silence, settles it
            })
            if (cancelled || nextUser || attempt || !hasSessionHint()) return
            // Probably a cold start: ask once more when the warm-up says it is up.
            const awake = await warmBackend()
            if (!cancelled) retryTimer = window.setTimeout(() => run(1), awake ? 0 : BACKGROUND_RETRY_MS)
        }
        const start = () => run(0)
        const idleId = 'requestIdleCallback' in window
            ? window.requestIdleCallback(start, { timeout: 3000 })
            : window.setTimeout(start, 1500)
        return () => {
            cancelled = true
            window.clearTimeout(retryTimer)
            if ('cancelIdleCallback' in window) window.cancelIdleCallback(idleId)
            window.clearTimeout(idleId)
        }
    }, [refreshSession])

    useReloadWhenOnline(sessionUnknown && !user, () => void refreshSession({ background: true }))

    useEffect(() => () => activeRequestControllerRef.current?.abort(), [])

    const signIn = useCallback(async ({ credential, selectBy = '', loginEventId = '' }) => {
        const controller = replaceActiveRequestController()
        setIsLoading(true)

        try {
            const data = await signInWithGoogleCredential(
                { credential, selectBy, loginEventId },
                { signal: controller.signal }
            )
            if (activeRequestControllerRef.current !== controller) return null

            const nextUser = data.user || null
            if (!nextUser) throw new Error('Google Sign-In returned an empty user session.')

            setUser(nextUser)
            setSessionHint(true)
            setSessionResolved(true)
            setSessionUnknown(false)
            void trackEvent('google_login_success', {
                provider: 'google',
                is_new_user: Boolean(data?.authMessage?.isNewUser),
            })

            return { user: nextUser, authMessage: data.authMessage || null }
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
                setIsLoading(false)
            }
        }
    }, [replaceActiveRequestController])

    useEffect(() => { dialogOpenRef.current = authDialog.isOpen }, [authDialog.isOpen])

    const sessionCheckRef = useRef(null)

    const closeAuthDialog = useCallback(() => {
        sessionCheckRef.current = null // closing cancels what was waiting for the check
        setAuthDialog((current) => ({ ...current, isOpen: false, checking: false }))
        setAuthDialogError('')
        setAuthSuccessMessage('')
        onAuthSuccessRef.current = null
    }, [])

    const setInlineSignIn = useCallback((shown) => {
        inlineSignInRef.current = shown
        setAuthDialogError('')
    }, [])

    // `expired`: the server has just refused this session, whatever we believed.
    const openAuthDialog = useCallback(({ reason = 'navbar', service = null, onSuccess, expired = false } = {}) => {
        if (expired) {
            setUser(null)
            setSessionHint(false)
            setSessionResolved(true)
            setSessionUnknown(false)
        } else if (user) {
            Promise.resolve(onSuccess?.(user)).catch(() => undefined)
            return
        }

        const openerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null
        const show = (checking) => {
            onAuthSuccessRef.current = typeof onSuccess === 'function' ? onSuccess : null
            setAuthDialogError('')
            setAuthDialog({ isOpen: true, checking, reason, service, openerElement })
        }

        if (expired || sessionResolved || !hasSessionHint()) {
            show(false)
            return
        }

        // A returning visitor whose idle check has not landed yet: ask the
        // backend first instead of showing a sign-in they do not need. If that
        // takes a moment, the dialog says so, and closing it cancels.
        const check = {}
        sessionCheckRef.current = check
        const timer = window.setTimeout(() => {
            if (sessionCheckRef.current === check) show(true)
        }, CHECK_DIALOG_AFTER_MS)
        void ensureSession().then((existingUser) => {
            window.clearTimeout(timer)
            if (sessionCheckRef.current !== check) return
            sessionCheckRef.current = null
            if (!existingUser) {
                show(false)
                return
            }
            closeAuthDialog()
            Promise.resolve(onSuccess?.(existingUser)).catch(() => undefined)
        })
    }, [closeAuthDialog, ensureSession, sessionResolved, user])

    const handleGoogleCredential = useCallback(async (response) => {
        if (authenticationInFlightRef.current) return

        const showError = (message) => {
            if (dialogOpenRef.current || inlineSignInRef.current) setAuthDialogError(message)
            else toast.error(message, ONE_TAP_TOAST)
        }

        const credential = String(response?.credential || '').trim()
        if (!credential) {
            showError('Google did not return a valid credential. Please try again.')
            return
        }

        authenticationInFlightRef.current = true
        setIsAuthenticating(true)
        setAuthDialogError('')
        if (!dialogOpenRef.current && !inlineSignInRef.current) toast.loading('Signing you in…', ONE_TAP_TOAST)

        try {
            const result = await signIn({
                credential,
                selectBy: String(response?.select_by || '').trim(),
                loginEventId: globalThis.crypto?.randomUUID?.() || '',
            })
            if (!result?.user) {
                toast.dismiss(ONE_TAP_TOAST.id)
                return
            }

            resetOneTapDismissals()
            const successCallback = onAuthSuccessRef.current
            const message = result.authMessage?.text || 'Signed in with Google'
            if (dialogOpenRef.current) {
                toast.dismiss(ONE_TAP_TOAST.id)
                setAuthSuccessMessage(message)
                await new Promise((resolve) => { setTimeout(resolve, SUCCESS_HOLD_MS) })
                closeAuthDialog()
            } else {
                toast.success(message, ONE_TAP_TOAST)
            }
            Promise.resolve(successCallback?.(result.user)).catch(() => undefined)
        } catch (error) {
            setAuthAttempt((current) => current + 1)
            if (error?.name === 'AbortError') toast.dismiss(ONE_TAP_TOAST.id)
            else {
                if (dialogOpenRef.current) toast.dismiss(ONE_TAP_TOAST.id)
                showError(error?.message || 'Unable to complete Google Sign-In.')
            }
        } finally {
            authenticationInFlightRef.current = false
            setIsAuthenticating(false)
        }
    }, [closeAuthDialog, signIn])

    /** Resolves to false when the server couldn't be reached and the browser is still signed in. */
    const signOut = useCallback(async () => {
        const signedInUser = user
        const controller = replaceActiveRequestController()
        setIsLoading(true)
        setUser(null)
        setSessionHint(false)
        setSessionResolved(true)
        setSessionUnknown(false)
        closeAuthDialog()
        disableGoogleAutoSelect()
        pauseOneTapAfterLogout()

        try {
            // Safe to repeat, and a sleeping backend often answers the second time.
            await logoutSession({ signal: controller.signal })
                .catch(() => logoutSession({ signal: controller.signal }))
        } catch {
            // The cookie is HttpOnly, so only the server can remove it: say so
            // instead of looking signed out until the next reload.
            if (!controller.signal.aborted) {
                setSessionHint(Boolean(signedInUser))
                setUser(signedInUser)
                toast.error('We couldn’t reach the server, so this browser is still signed in. Please try again when you’re online.')
            }
            return false
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
                setIsLoading(false)
            }
        }
        return true
    }, [closeAuthDialog, replaceActiveRequestController, user])

    const updateProfile = useCallback(async (payload) => {
        const controller = replaceActiveRequestController()

        try {
            const data = await updateAuthProfile(payload, { signal: controller.signal })
            if (activeRequestControllerRef.current !== controller) return null

            const nextUser = data.user || null
            setUser(nextUser)
            return nextUser
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
            }
        }
    }, [replaceActiveRequestController])

    const uploadAvatar = useCallback(async (file) => {
        const controller = replaceActiveRequestController()

        try {
            const data = await uploadAuthAvatar(file, { signal: controller.signal })
            if (activeRequestControllerRef.current !== controller) return null
            const nextUser = data.user || null
            setUser(nextUser)
            return nextUser
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
            }
        }
    }, [replaceActiveRequestController])

    const removeAvatar = useCallback(async () => {
        const controller = replaceActiveRequestController()

        try {
            const data = await deleteAuthAvatar({ signal: controller.signal })
            if (activeRequestControllerRef.current !== controller) return null
            const nextUser = data.user || null
            setUser(nextUser)
            return nextUser
        } finally {
            if (activeRequestControllerRef.current === controller) {
                activeRequestControllerRef.current = null
            }
        }
    }, [replaceActiveRequestController])

    const value = useMemo(
        () => ({
            user,
            isLoading,
            isAuthenticated: Boolean(user),
            isAuthenticating,
            isAuthDialogOpen: authDialog.isOpen,
            authAttempt,
            authError: authDialogError,
            setInlineSignIn,
            confirmSignedOut,
            handleGoogleCredential,
            sessionResolved,
            sessionUnknown,
            ensureSession,
            openAuthDialog,
            closeAuthDialog,
            signIn,
            signOut,
            updateProfile,
            uploadAvatar,
            removeAvatar,
            refreshSession,
        }),
        [
            user,
            isLoading,
            isAuthenticating,
            authDialog.isOpen,
            authAttempt,
            authDialogError,
            setInlineSignIn,
            confirmSignedOut,
            handleGoogleCredential,
            sessionResolved,
            sessionUnknown,
            ensureSession,
            openAuthDialog,
            closeAuthDialog,
            signIn,
            signOut,
            updateProfile,
            uploadAvatar,
            removeAvatar,
            refreshSession,
        ]
    )

    return (
        <AuthContext.Provider value={value}>
            {children}
            <GoogleAuthDialog
                attemptKey={authAttempt}
                checking={authDialog.checking}
                successMessage={authSuccessMessage}
                error={authDialogError}
                isAuthenticating={isAuthenticating}
                isOpen={authDialog.isOpen}
                onClose={closeAuthDialog}
                onCredential={handleGoogleCredential}
                openerElement={authDialog.openerElement}
                reason={authDialog.reason}
                service={authDialog.service}
            />
        </AuthContext.Provider>
    )
}

export const useAuthContext = () => {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuthContext must be used within AuthProvider')
    return context
}

AuthProvider.propTypes = {
    children: PropTypes.node.isRequired,
}
