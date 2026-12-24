// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// "Support this article". Signing in is triggered here for
// signed-out readers (D-002); the count and the support call are unchanged.

import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import toast from 'react-hot-toast'
import useAuth from '../../hooks/useAuth'
import { fetchSupportStatus, supportBlogPost } from '../../services/blogSupport'
import { trackEvent } from '../../utils/analytics'
import { Heart } from 'lucide-react'
import Button from '../controls/Button'
import { useReloadWhenOnline } from '../../hooks/useConnection'

function SupportButton({ slug, title, content = '' }) {
    const { isAuthenticated, isLoading, openAuthDialog } = useAuth()
    const [supportCount, setSupportCount] = useState(null) // null: not known, so nothing is claimed
    const [supported, setSupported] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const normalizedSlug = useMemo(() => String(slug || '').trim().toLowerCase(), [slug])

    const loadStatus = useCallback(async () => {
        if (!normalizedSlug) {
            setSupportCount(null)
            setSupported(false)
            return
        }

        try {
            const data = await fetchSupportStatus(normalizedSlug)
            setSupportCount(Number(data.totalSupporters || 0))
            setSupported(Boolean(data.supported))
        } catch {
            setSupportCount(null)
        }
    }, [normalizedSlug])

    useEffect(() => {
        loadStatus()
    }, [loadStatus, isAuthenticated])
    useReloadWhenOnline(supportCount === null, loadStatus)

    const runSupportRequest = useCallback(async () => {
        if (!normalizedSlug || isSubmitting) {
            return
        }

        if (supported) {
            toast.success('Already supported')
            return
        }

        const previousCount = supportCount
        const previousSupported = supported

        setIsSubmitting(true)
        setSupported(true)
        setSupportCount((current) => (current === null ? null : current + 1))

        try {
            const data = await supportBlogPost({
                slug: normalizedSlug,
                title,
                content,
            })

            setSupportCount(Number(data.totalSupporters || previousCount + 1))
            setSupported(Boolean(data.supported))

            if (data.alreadySupported) {
                toast.success('Already supported')
            } else {
                toast.success('Thanks for the support.')
            }
        } catch (error) {
            setSupportCount(previousCount)
            setSupported(previousSupported)

            const message = error?.message || 'Unable to support right now'
            if (error?.status === 401 || /sign in|session/i.test(message)) {
                openAuthDialog({ reason: 'blog-support', onSuccess: runSupportRequest })
            } else {
                toast.error(message)
            }
        } finally {
            setIsSubmitting(false)
        }
    }, [normalizedSlug, title, content, isSubmitting, supported, supportCount, openAuthDialog])

    const onSupportClick = async () => {
        if (isSubmitting) {
            return
        }

        void trackEvent('blog_support_click', {
            slug: normalizedSlug,
            is_authenticated: Boolean(isAuthenticated),
            already_supported: Boolean(supported),
        })

        if (!isAuthenticated) {
            openAuthDialog({ reason: 'blog-support', onSuccess: runSupportRequest })
            return
        }

        await runSupportRequest()
    }

    return (
        <div className="po-support">
            <p>
                Did this help? Support the article.
                <span className="po-support__count" aria-live="polite">
                    {supportCount === null ? '\u00a0' : `${supportCount} ${supportCount === 1 ? 'supporter' : 'supporters'}`}
                </span>
            </p>
            <Button icon={Heart} kind={supported ? 'outline' : 'solid'} loading={isSubmitting} disabled={isLoading} onClick={onSupportClick}>
                {supported ? 'Supported' : 'Support this article'}
            </Button>
        </div>
    )
}

SupportButton.propTypes = {
    slug: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    content: PropTypes.string,
}

export default SupportButton
