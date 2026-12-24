// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useState } from 'react'
import useAuth from '../../hooks/useAuth'
import Anchor from './Anchor'
import './controls.css'

/** Signed-in visitors only: their picture, or their initial, opens their activity. */
export default function AccountLink() {
    const { user, isAuthenticated } = useAuth()
    const [failed, setFailed] = useState('')
    if (!isAuthenticated || !user) return null

    const picture: string = user.picture || ''
    return (
        <Anchor href="/my-activity" className="ds-icon-button" aria-label="My activity">
            {picture && picture !== failed ? (
                <img
                    src={picture}
                    alt=""
                    width={24}
                    height={24}
                    className="ds-account"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onError={() => setFailed(picture)}
                />
            ) : (
                <span className="ds-account" aria-hidden="true">
                    {String(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
                </span>
            )}
        </Anchor>
    )
}
