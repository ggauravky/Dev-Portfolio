import { useEffect, useId, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Check, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import useAuth from '../../hooks/useAuth'
import { useSlow } from '../../hooks/useConnection'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import Button from '../controls/Button'
import { Input, Textarea } from '../controls/Field'
import '../controls/dialog.css'
import '../layout/reading.css'
import '../../styles/activity.css'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_FILE_SIZE = 4 * 1024 * 1024

const validateWebsite = (value) => {
    if (!value) return true
    try {
        const url = new URL(value)
        return ['http:', 'https:'].includes(url.protocol)
    } catch {
        return false
    }
}

export default function ProfileEditorDialog({ isOpen, onClose, openerRef }) {
    const { user, updateProfile, uploadAvatar, removeAvatar } = useAuth()
    const titleId = useId()
    const firstInputRef = useRef(null)
    const dialogRef = useRef(null)
    const [form, setForm] = useState({ displayName: '', bio: '', location: '', website: '', offersOptIn: false })
    const [avatarFile, setAvatarFile] = useState(null)
    const [previewUrl, setPreviewUrl] = useState('')
    const [error, setError] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [isRemovingAvatar, setIsRemovingAvatar] = useState(false)
    const slow = useSlow(isSaving || isRemovingAvatar)

    // Filled once per opening. It used to follow `user` and `isSaving` too, so
    // pressing Save put the old values back and wiped the error (D-198).
    const userRef = useRef(user)
    userRef.current = user
    useEffect(() => {
        if (!isOpen) return undefined
        const current = userRef.current
        setForm({
            displayName: current?.displayName || current?.name || '',
            bio: current?.bio || '',
            location: current?.location || '',
            website: current?.website || '',
            offersOptIn: Boolean(current?.offersOptIn),
        })
        setAvatarFile(null)
        setPreviewUrl('')
        setError('')
        const focusTimer = window.setTimeout(() => firstInputRef.current?.focus(), 40)
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        return () => {
            window.clearTimeout(focusTimer)
            document.body.style.overflow = previousOverflow
            openerRef?.current?.focus()
        }
    }, [isOpen, openerRef])

    useEffect(() => {
        if (!isOpen || isSaving) return undefined
        const handleKeyDown = (event) => { if (event.key === 'Escape') onClose() }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, isSaving, onClose])

    useEffect(() => {
        if (!avatarFile) {
            setPreviewUrl('')
            return undefined
        }
        const objectUrl = URL.createObjectURL(avatarFile)
        setPreviewUrl(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [avatarFile])

    useFocusTrap(dialogRef, isOpen, { initialFocusRef: firstInputRef })

    if (!isOpen) return null

    const handleFieldChange = (event) => {
        const { name, value } = event.target
        setForm((current) => ({ ...current, [name]: value }))
        setError('')
    }

    const handleAvatarChange = (event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        if (!ACCEPTED_TYPES.has(file.type)) {
            setError('Choose a JPEG, PNG, or WebP image.')
            return
        }
        if (file.size > MAX_FILE_SIZE) {
            setError('Profile image must be 4 MB or smaller.')
            return
        }
        setAvatarFile(file)
        setError('')
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        const clean = {
            displayName: form.displayName.trim(),
            bio: form.bio.trim(),
            location: form.location.trim(),
            website: form.website.trim(),
        }
        if (clean.displayName.length < 2 || clean.displayName.length > 80) {
            setError('Display name must be between 2 and 80 characters.')
            return
        }
        if (clean.bio.length > 180 || clean.location.length > 80 || clean.website.length > 300) {
            setError('One or more profile fields are too long.')
            return
        }
        if (!validateWebsite(clean.website)) {
            setError('Website must start with http:// or https://.')
            return
        }

        setIsSaving(true)
        setError('')
        try {
            // Sent only when it changes, so the saved consent date stays true.
            const offersChanged = form.offersOptIn !== Boolean(user?.offersOptIn)
            await updateProfile(offersChanged ? { ...clean, offersOptIn: form.offersOptIn } : clean)
            if (avatarFile) await uploadAvatar(avatarFile)
            toast.success('Profile updated')
            onClose()
        } catch (requestError) {
            setError(requestError?.message || 'Unable to update your profile right now.')
        } finally {
            setIsSaving(false)
        }
    }

    const handleRemoveAvatar = async () => {
        if (!user?.hasCustomAvatar || isRemovingAvatar) return
        setIsRemovingAvatar(true)
        setError('')
        try {
            await removeAvatar()
            setAvatarFile(null)
            toast.success('Custom profile image removed')
        } catch (requestError) {
            setError(requestError?.message || 'Unable to remove your profile image.')
        } finally {
            setIsRemovingAvatar(false)
        }
    }

    return (
        <div
            className="ds-dialog-scrim"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSaving) onClose()
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="ds-dialog ds-dialog--wide"
            >
                <div className="ds-dialog__head">
                    <div>
                        <p className="ds-dialog__kicker">Account profile</p>
                        <h2 id={titleId}>Edit your profile</h2>
                    </div>
                    <button type="button" onClick={onClose} disabled={isSaving} className="ds-icon-button ds-dialog__close" aria-label="Close profile editor">
                        <X strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="ds-dialog__body ds-form">
                    <div className="ac-photo">
                        <img src={previewUrl || user?.picture} alt={`${user?.name || 'User'} profile preview`} className="ac-avatar" referrerPolicy="no-referrer" />
                        <div>
                            <p className="rd-title">Profile image</p>
                            <p className="rd-note">JPEG, PNG, or WebP. Maximum 4 MB. Images are cropped to a square.</p>
                            <div className="ac-photo__actions">
                                <label className="ds-button ds-button--outline ac-file">
                                    {avatarFile ? 'Choose another' : 'Change image'}
                                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} className="sr-only" />
                                </label>
                                {user?.hasCustomAvatar ? (
                                    <Button icon={Trash2} onClick={handleRemoveAvatar} disabled={isSaving} loading={isRemovingAvatar}>
                                        Remove custom image
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    <Input ref={firstInputRef} wide label="Display name" name="displayName" value={form.displayName} onChange={handleFieldChange} maxLength={80} required />
                    <Textarea wide label="Bio" name="bio" value={form.bio} onChange={handleFieldChange} maxLength={180} rows={3} placeholder="A short note about you" hint={`${form.bio.length}/180`} />
                    <Input label="Location" name="location" value={form.location} onChange={handleFieldChange} maxLength={80} placeholder="Lucknow, India" />
                    <Input label="Website" name="website" type="url" value={form.website} onChange={handleFieldChange} maxLength={300} placeholder="https://example.com" />
                    <Input wide label="Google account email" value={user?.email || ''} readOnly hint="Managed by Google and locked for account security." />
                    <label className="ds-check">
                        <input
                            type="checkbox"
                            checked={form.offersOptIn}
                            onChange={(event) => setForm((current) => ({ ...current, offersOptIn: event.target.checked }))}
                        />
                        Email me offers. Untick to stop them.
                    </label>

                    {error ? <p role="alert" className="ds-form__message ds-form__error">{error}</p> : null}
                    <p role="status" className="ds-form__status">{slow ? 'Still saving. The server may be waking up, which can take up to a minute.' : ''}</p>

                    <div className="ds-dialog__foot">
                        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
                        <Button type="submit" kind="solid" icon={Check} loading={isSaving}>
                            {isSaving ? 'Saving...' : 'Save profile'}
                        </Button>
                    </div>
                </form>
            </section>
        </div>
    )
}

ProfileEditorDialog.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    openerRef: PropTypes.shape({ current: PropTypes.object }),
}

ProfileEditorDialog.defaultProps = {
    openerRef: null,
}
