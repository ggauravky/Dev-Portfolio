// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Account controls (D-139, kept in D-140).
// - AccountSlot: the top bar's sign-in / profile control on desktop. It has one
//   fixed box, so signed out, checking and signed in all paint inside it and
//   nothing beside it moves (no layout shift).
// - AccountRows: the same states as rows in the mobile menu.
// Both use plain useAuth(): no /api/auth/me on first paint (D-123).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import { History, LogIn, LogOut, UserRound } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { hasSessionHint } from '../../utils/sessionHint'

const getProfileInitial = (user) => String(user?.name || user?.email || 'U').slice(0, 1).toUpperCase()
const getFirstName = (user) => String(user?.name || user?.email || '').trim().split(/[\s@]/)[0]

export function ProfileAvatar({ user, size = 28 }) {
    const [imageFailed, setImageFailed] = useState(false)
    useEffect(() => setImageFailed(false), [user?.picture])

    if (user?.picture && !imageFailed) {
        return (
            <img
                src={user.picture}
                alt=""
                width={size}
                height={size}
                className="chrome-avatar"
                style={{ width: size, height: size }}
                referrerPolicy="no-referrer"
                decoding="async"
                onError={() => setImageFailed(true)}
            />
        )
    }
    return (
        <span className="chrome-avatar chrome-avatar--initial" style={{ width: size, height: size }} aria-hidden="true">
            {getProfileInitial(user)}
        </span>
    )
}

ProfileAvatar.propTypes = { user: PropTypes.object, size: PropTypes.number }

function useAccount() {
    const { user, isAuthenticated, isAuthenticating, isLoading, sessionResolved, openAuthDialog, signOut } = useAuth()
    const signedIn = isAuthenticated && Boolean(user)
    // A returning browser (hint set) waits for the idle /me answer instead of
    // flashing "Sign in" first; the box stays the same size either way.
    const pending = !signedIn && (isAuthenticating || (!sessionResolved && (isLoading || hasSessionHint())))

    const logOut = useCallback(async () => {
        try {
            // signOut explains a failure itself.
            if (await signOut()) toast.success('Logged out')
        } catch (error) {
            toast.error(error?.message || 'Unable to log out right now')
        }
    }, [signOut])

    // openAuthDialog waits for a pending session check itself and skips the
    // dialog if the browser turns out to be signed in.
    const signIn = useCallback(() => openAuthDialog({ reason: 'navbar' }), [openAuthDialog])

    return { user, signedIn, pending, signIn, logOut }
}

export function AccountSlot() {
    const { user, signedIn, pending, signIn, logOut } = useAccount()
    const [open, setOpen] = useState(false)
    const rootRef = useRef(null)
    const buttonRef = useRef(null)
    const { pathname } = useLocation()

    useEffect(() => setOpen(false), [pathname])
    useEffect(() => {
        if (!signedIn) setOpen(false)
    }, [signedIn])

    useEffect(() => {
        if (!open) return undefined
        const closeIfOutside = (event) => {
            if (!rootRef.current?.contains(event.target)) setOpen(false)
        }
        const onKey = (event) => {
            if (event.key === 'Escape') {
                setOpen(false)
                buttonRef.current?.focus()
            }
        }
        document.addEventListener('pointerdown', closeIfOutside)
        document.addEventListener('keydown', onKey)
        document.addEventListener('focusin', closeIfOutside)
        return () => {
            document.removeEventListener('pointerdown', closeIfOutside)
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('focusin', closeIfOutside)
        }
    }, [open])

    if (!signedIn) {
        return (
            <div className="chrome-account">
                <button
                    type="button"
                    className="chrome-action chrome-account__button"
                    onClick={signIn}
                    aria-busy={pending || undefined}
                >
                    <UserRound size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span className={`chrome-account__name ${pending ? 'is-pending' : ''}`}>Sign in</span>
                </button>
            </div>
        )
    }

    return (
        <div ref={rootRef} className="chrome-account">
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="chrome-action chrome-account__button"
                aria-label={`Account: ${user.name || user.email}`}
                aria-expanded={open}
                aria-controls="chrome-account-menu"
            >
                <ProfileAvatar user={user} size={24} />
                <span className="chrome-account__name" aria-hidden="true">{getFirstName(user)}</span>
            </button>
            {open ? (
                <div id="chrome-account-menu" className="chrome-account__menu">
                    <div className="chrome-account__who">
                        <p className="truncate text-small text-paper">{user.name || 'Google account'}</p>
                        <p className="truncate text-small text-muted">{user.email}</p>
                    </div>
                    <Link to="/my-activity" className="chrome-menu-item">My activity</Link>
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false)
                            logOut()
                        }}
                        className="chrome-menu-item"
                    >
                        Log out
                    </button>
                </div>
            ) : null}
        </div>
    )
}

export function AccountRows({ onNavigate }) {
    const { user, signedIn, pending, signIn, logOut } = useAccount()

    if (!signedIn) {
        return (
            <button
                type="button"
                className="mnav-tool"
                onClick={() => {
                    onNavigate?.()
                    signIn()
                }}
                aria-busy={pending || undefined}
            >
                <LogIn size={18} strokeWidth={1.5} aria-hidden="true" />
                <span>Sign in</span>
            </button>
        )
    }

    return (
        <>
            <div className="mnav-who">
                <ProfileAvatar user={user} size={32} />
                <span className="mnav-who__text">
                    <span className="mnav-who__name">{user.name || 'Google account'}</span>
                    <span className="mnav-who__email">{user.email}</span>
                </span>
            </div>
            <Link to="/my-activity" className="mnav-tool" onClick={onNavigate}>
                <History size={18} strokeWidth={1.5} aria-hidden="true" />
                <span>My activity</span>
            </Link>
            <button
                type="button"
                className="mnav-tool"
                onClick={() => {
                    onNavigate?.()
                    logOut()
                }}
            >
                <LogOut size={18} strokeWidth={1.5} aria-hidden="true" />
                <span>Log out</span>
            </button>
        </>
    )
}

AccountRows.propTypes = { onNavigate: PropTypes.func }
