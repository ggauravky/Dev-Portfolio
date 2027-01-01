// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Passkeys in My Activity (D-256): see, add, name and remove them. One panel is open
// at a time. Each change first needs Google to confirm the person, which the server
// checks again; creating the passkey is then its own press, because Safari opens the
// dialog only right after one.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode, Ref } from 'react'
import { KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'
import useAuth from '../../hooks/useAuth'
import { useReloadWhenOnline } from '../../hooks/useConnection'
import { createRequestHolder, runPasskeyTap } from '../../lib/passkeyFlow'
import { suggestPasskeyName } from '../../lib/passkeySupport'
import { isUnanswered } from '../../lib/request'
import {
    canUsePasskeys, confirmWithGoogle, createPasskey, fetchCreationRequest, fetchPasskeys,
    forgetPasskey, passkeysAreOn, passkeysWereOn, removePasskey, renamePasskey, savePasskey,
} from '../../services/passkeys'
import GoogleSignInButton from '../auth/GoogleSignInButton'
import Button from '../controls/Button'
import { Input } from '../controls/Field'
import Section from '../layout/Section'

type Passkey = {
    id: string
    credentialId: string
    name: string
    synced: boolean
    createdAt: string
    lastUsedAt: string | null
    current: boolean
}
type Listing = { passkeys: Passkey[]; limit: number; confirmedForSeconds: number }
type Panel = { kind: 'add' } | { kind: 'rename' | 'remove'; passkey: Passkey }
type Failure = { message?: string; code?: string; kind?: string; status?: number; name?: string }
type Message = { text: string; bad?: boolean }

const MAX_NAME = 50

const formatDate = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

const PURPOSE = {
    add: 'Before you add a passkey',
    rename: 'Before you rename this passkey',
    remove: 'Before you remove this passkey',
}

/** The words for each step of creating one (the views come from lib/passkeyFlow.js). */
const CREATING: Record<string, Message> = {
    passkeyOpening: { text: 'Getting ready…' },
    passkeyWaking: { text: 'The server is slow to answer. This can take up to a minute.' },
    passkeyReady: { text: 'Ready now. Press Create passkey once more.' },
    passkeyPrompt: { text: 'Follow the steps your device shows.' },
    passkeyVerifying: { text: 'Saving your passkey…' },
    passkeySlow: { text: 'Still saving. The server is slow to answer.' },
    passkeyCancelled: { text: 'No passkey was created. You can try again whenever you like.' },
    passkeyAgain: { text: 'That request ran out. Press Create passkey again.' },
    passkeyLimit: { text: 'Too many tries. Wait a minute, then try again.', bad: true },
    passkeyUnusable: { text: 'This device could not create a passkey. Try another browser or device.', bad: true },
    passkeyUnanswered: { text: 'The server did not reply and the passkey is not saved. Please try again.', bad: true },
    offline: { text: 'You’re offline. Reconnect, then try again.', bad: true },
}
const BUSY = new Set(['passkeyOpening', 'passkeyWaking', 'passkeyPrompt', 'passkeyVerifying', 'passkeySlow'])

const wordFailure = (view: string, error?: Failure): Message => {
    if (error?.name === 'InvalidStateError' || error?.code === 'PASSKEY_EXISTS') {
        return { text: 'This device already has a passkey for your account.' }
    }
    if (view === 'passkeyUnusable' && error?.status && error.message) return { text: error.message, bad: true }
    return CREATING[view]
}

function Status({ message }: { message: Message | null }) {
    return <p role="status" className={message?.bad ? 'ds-form__status ac-failed' : 'ds-form__status'}>{message?.text}</p>
}

export default function PasskeySection({ onChange }: { onChange: () => void }) {
    const { refreshSession } = useAuth()
    const [on, setOn] = useState(passkeysWereOn)
    const [canAdd, setCanAdd] = useState(true)
    const [listing, setListing] = useState<Listing | null>(null)
    const [loadError, setLoadError] = useState('')
    const [freshUntil, setFreshUntil] = useState(0)
    const [panel, setPanel] = useState<Panel | null>(null)
    const section = useRef<HTMLDivElement>(null)
    const opener = useRef('')

    const load = useCallback(async () => {
        try {
            const next = await fetchPasskeys() as Listing
            setListing(next)
            setFreshUntil(Date.now() + next.confirmedForSeconds * 1000)
            setLoadError('')
            return next
        } catch (error) {
            const { status, message } = error as Failure
            // Signed out elsewhere: the page then shows its own sign-in.
            if (status === 401) void refreshSession({ background: true })
            setLoadError(message || 'Your passkeys could not be loaded.')
            return null
        }
    }, [refreshSession])

    useEffect(() => {
        let gone = false
        const start = async () => {
            const available = await passkeysAreOn()
            if (gone) return
            setOn(available)
            if (!available) return
            void canUsePasskeys().then((can) => { if (!gone) setCanAdd(can) })
            void load()
        }
        void start()
        return () => { gone = true }
    }, [load])

    useReloadWhenOnline(Boolean(on && loadError), () => void load())

    const open = (next: Panel) => {
        opener.current = next.kind === 'add' ? 'add' : `${next.kind}-${next.passkey.id}`
        setPanel(next)
    }
    const close = () => {
        setPanel(null)
        // Back to the button that opened it, or to Add when that row is gone.
        window.requestAnimationFrame(() => {
            const find = (name: string) => section.current?.querySelector<HTMLElement>(`[data-open="${name}"]`)
            ;(find(opener.current) || find('add'))?.focus()
        })
    }
    const finish = async (message: string) => {
        await load()
        close()
        toast.success(message)
        onChange()
    }
    const needGoogle = () => setFreshUntil(0)

    if (!on) return null

    const passkeys = listing?.passkeys || []
    const full = Boolean(listing && passkeys.length >= listing.limit)
    const fresh = Date.now() < freshUntil

    const body = (current: Panel): ReactNode => {
        if (!fresh) {
            return (
                <ConfirmStep
                    purpose={PURPOSE[current.kind]}
                    onConfirmed={(seconds) => setFreshUntil(Date.now() + seconds * 1000)}
                    recheck={async () => {
                        const user = await refreshSession({ background: true })
                        const next = user ? await load() : null
                        return Boolean(next && next.confirmedForSeconds > 0)
                    }}
                    onCancel={close}
                />
            )
        }
        const shared = { load, onCancel: close, onDone: finish, needGoogle }
        if (current.kind === 'add') return <AddForm {...shared} />
        return current.kind === 'rename'
            ? <RenameForm {...shared} passkey={current.passkey} />
            : <RemoveForm {...shared} passkey={current.passkey} />
    }

    const rowButton = (kind: 'rename' | 'remove', passkey: Passkey, label: string) => (
        <button
            type="button"
            className="ds-text-link ac-act"
            data-open={`${kind}-${passkey.id}`}
            aria-expanded={panel?.kind === kind && panel.passkey.id === passkey.id}
            aria-label={`${label} ${passkey.name}`}
            onClick={() => open({ kind, passkey })}
        >
            {label}
        </button>
    )

    return (
        <Section id="passkeys" label="Passkeys">
            <div ref={section} className="ds-inset ac-passkeys">
                <p className="rd-note">
                    Sign in with your fingerprint, face or screen lock instead of opening Google. Google keeps working as before.
                </p>

                {loadError ? (
                    <p role="alert" className="ds-form__message ds-form__error">
                        {loadError} <button type="button" className="ds-text-link" onClick={() => void load()}>Try again</button>
                    </p>
                ) : null}
                {!listing && !loadError ? <p role="status" className="rd-note">Loading your passkeys…</p> : null}
                {listing && !passkeys.length ? <p className="rd-note">You have no passkeys yet.</p> : null}

                {passkeys.length ? (
                    <ul className="rd-rows">
                        {passkeys.map((passkey) => (
                            <li key={passkey.id} className="rd-row">
                                <p className="rd-label">Added {formatDate(passkey.createdAt)}</p>
                                <div>
                                    <p className="rd-title ac-value">{passkey.name}</p>
                                    <p className="rd-note">
                                        {passkey.lastUsedAt ? `Last used ${formatDate(passkey.lastUsedAt)}` : 'Not used yet'}
                                        {passkey.synced ? ', synced across your devices' : ', on one device only'}
                                        {passkey.current ? ', used for this sign-in' : ''}
                                    </p>
                                    <div className="ac-actions">
                                        {rowButton('rename', passkey, 'Rename')}
                                        {rowButton('remove', passkey, 'Remove')}
                                    </div>
                                    {panel && panel.kind !== 'add' && panel.passkey.id === passkey.id
                                        ? <div key={panel.kind} className="ac-passkey-panel">{body(panel)}</div>
                                        : null}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : null}

                {listing && panel?.kind === 'add' ? <div className="ac-passkey-panel">{body(panel)}</div> : null}
                {listing && panel?.kind !== 'add' ? (
                    <div className="ac-passkey-add">
                        {canAdd && !full ? (
                            <button type="button" data-open="add" className="ds-button ds-button--outline" onClick={() => open({ kind: 'add' })}>
                                <KeyRound aria-hidden="true" />Add a passkey
                            </button>
                        ) : (
                            <p className="rd-note" tabIndex={-1} data-open="add">
                                {full
                                    ? `You have ${listing.limit} passkeys, which is the most you can save. Remove one to add another.`
                                    : 'This browser can’t create a passkey. Open this page in Chrome, Safari, Edge or Firefox to add one.'}
                            </p>
                        )}
                    </div>
                ) : null}
            </div>
        </Section>
    )
}

/** Moves the focus into a panel that has just opened. */
function usePanelFocus<T extends HTMLElement>() {
    const ref = useRef<T>(null)
    useEffect(() => { ref.current?.focus() }, [])
    return ref
}

type ConfirmProps = { purpose: string; onConfirmed: (seconds: number) => void; recheck: () => Promise<boolean>; onCancel: () => void }

function ConfirmStep({ purpose, onConfirmed, recheck, onCancel }: ConfirmProps) {
    const heading = usePanelFocus<HTMLHeadingElement>()
    const busy = useRef(false)
    const [checking, setChecking] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const [error, setError] = useState('')

    const confirm = async ({ credential }: { credential?: string }) => {
        if (busy.current || !credential) return
        busy.current = true
        setChecking(true)
        setError('')
        try {
            const { confirmedForSeconds } = await confirmWithGoogle(credential)
            onConfirmed(confirmedForSeconds)
        } catch (reason) {
            const failure = reason as Failure
            // Without a reply it may have worked, or the session may have ended.
            const worked = (isUnanswered(failure) || failure.status === 401) && await recheck()
            if (!worked) {
                setError(failure.message || 'Google could not confirm it is you.')
                setAttempt((count) => count + 1)
            }
        } finally {
            busy.current = false
            setChecking(false)
        }
    }

    return (
        <>
            <h3 ref={heading} tabIndex={-1} className="rd-title">Confirm it’s you</h3>
            <p className="rd-note">{purpose}, continue with the same Google account. It lasts ten minutes and you stay signed in.</p>
            <GoogleSignInButton attemptKey={attempt} error={error} isAuthenticating={checking} onCredential={confirm} />
            <div><Button onClick={onCancel}>Cancel</Button></div>
        </>
    )
}

type FormProps = {
    load: () => Promise<Listing | null>
    onCancel: () => void
    onDone: (message: string) => Promise<void>
    needGoogle: () => void
}

const NameInput = ({ inputRef, ...rest }: { inputRef: Ref<HTMLInputElement>; value: string; readOnly: boolean; onChange: (event: ChangeEvent<HTMLInputElement>) => void }) => (
    <Input ref={inputRef} label="Name" hint="So you can tell your passkeys apart." required maxLength={MAX_NAME} autoComplete="off" {...rest} />
)

function AddForm({ load, onCancel, onDone, needGoogle }: FormProps) {
    const input = usePanelFocus<HTMLInputElement>()
    const [name, setName] = useState(suggestPasskeyName)
    const [holder] = useState(() => createRequestHolder(fetchCreationRequest))
    const [view, setView] = useState('')
    const [message, setMessage] = useState<Message | null>(null)
    const attempt = useRef<AbortController | null>(null)
    const busy = BUSY.has(view)

    useEffect(() => {
        holder.prepare()
        return () => attempt.current?.abort()
    }, [holder])

    const create = async (event: FormEvent) => {
        event.preventDefault()
        if (attempt.current) return
        const controller = new AbortController()
        attempt.current = controller
        const finalName = name.trim()
        const done = async () => {
            await onDone('Passkey saved')
            return true
        }
        try {
            await runPasskeyTap({
                holder,
                signal: controller.signal,
                prompt: (options: unknown) => createPasskey(options, controller.signal),
                send: async (credential: { id: string }) => {
                    try {
                        await savePasskey(credential, finalName)
                    } catch (error) {
                        // Refused for certain: the device shouldn't keep a passkey that can't sign in.
                        const { status, code } = error as Failure
                        if (status && status < 500 && code !== 'PASSKEY_EXISTS') void forgetPasskey(credential.id)
                        throw error
                    }
                    return done()
                },
                didItWork: async (credential: { id: string }) => {
                    const next = await load()
                    return next?.passkeys.some(({ credentialId }) => credentialId === credential.id) ? done() : false
                },
                show: (next: string, error?: Failure) => {
                    setView(next)
                    setMessage(wordFailure(next, error))
                    if (error?.code === 'GOOGLE_CONFIRM_REQUIRED') needGoogle()
                },
            })
        } finally {
            if (attempt.current === controller) attempt.current = null
        }
    }

    return (
        <form className="ac-passkey-form" onSubmit={create} aria-busy={busy || undefined}>
            <NameInput inputRef={input} value={name} readOnly={busy} onChange={(event) => setName(event.target.value)} />
            <div className="ac-passkey-buttons">
                <Button kind="solid" type="submit" icon={KeyRound} loading={busy} disabled={!name.trim()}>Create passkey</Button>
                <Button onClick={onCancel}>Cancel</Button>
            </div>
            <Status message={message} />
        </form>
    )
}

/** Renaming and removing: one request, and the list decides when no reply came. */
function useChange({ load, onDone, needGoogle }: FormProps) {
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState<Message | null>(null)
    const running = useRef(false)

    const run = async (send: () => Promise<unknown>, isDone: (listing: Listing) => boolean, done: string) => {
        if (running.current) return
        running.current = true
        setBusy(true)
        setMessage(null)
        try {
            await send()
            await onDone(done)
        } catch (reason) {
            const error = reason as Failure
            if (error.code === 'GOOGLE_CONFIRM_REQUIRED') return needGoogle()
            const settled = isUnanswered(error) || [401, 404].includes(error.status || 0)
            const listing = settled ? await load() : null
            if (listing && isDone(listing)) return await onDone(done)
            setMessage({ text: error.message || 'That didn’t work. Please try again.', bad: true })
        } finally {
            running.current = false
            setBusy(false)
        }
        return undefined
    }
    return { busy, message, run }
}

function RenameForm({ passkey, ...rest }: FormProps & { passkey: Passkey }) {
    const input = usePanelFocus<HTMLInputElement>()
    const [name, setName] = useState(passkey.name)
    const { busy, message, run } = useChange(rest)
    const submit = (event: FormEvent) => {
        event.preventDefault()
        const next = name.trim()
        void run(
            () => renamePasskey(passkey.id, next),
            ({ passkeys }) => passkeys.some((item) => item.id === passkey.id && item.name === next),
            'Passkey renamed',
        )
    }
    return (
        <form className="ac-passkey-form" onSubmit={submit}>
            <NameInput inputRef={input} value={name} readOnly={busy} onChange={(event) => setName(event.target.value)} />
            <div className="ac-passkey-buttons">
                <Button kind="solid" type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : 'Save name'}</Button>
                <Button onClick={rest.onCancel}>Cancel</Button>
            </div>
            <Status message={message} />
        </form>
    )
}

function RemoveForm({ passkey, ...rest }: FormProps & { passkey: Passkey }) {
    const heading = usePanelFocus<HTMLHeadingElement>()
    const { busy, message, run } = useChange(rest)
    const remove = () => run(
        async () => {
            await removePasskey(passkey.id)
            void forgetPasskey(passkey.credentialId)
        },
        ({ passkeys }) => !passkeys.some((item) => item.id === passkey.id),
        'Passkey removed',
    )
    return (
        <>
            <h3 ref={heading} tabIndex={-1} className="rd-title ac-value">Remove “{passkey.name}”?</h3>
            <p className="rd-note">It can no longer sign you in, and every session it opened ends. Your account and Google sign-in stay as they are.</p>
            <div className="ac-passkey-buttons">
                <Button kind="solid" disabled={busy} onClick={() => void remove()}>{busy ? 'Removing…' : 'Remove passkey'}</Button>
                <Button onClick={rest.onCancel}>Keep it</Button>
            </div>
            <Status message={message} />
        </>
    )
}
