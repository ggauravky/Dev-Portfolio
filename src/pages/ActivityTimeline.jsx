import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PropTypes from 'prop-types'
import useSEO from '../hooks/useSEO'
import { staticSeo } from '../lib/seo'
import useAuth from '../hooks/useAuth'
import { fetchMyActivityTimeline } from '../services/activity'
import { fetchMySupports } from '../services/blogSupport'
import { fetchPaymentReceipt } from '../services/payment'
import { trackEvent } from '../utils/analytics'
import { useReloadWhenOnline, useSlow } from '../hooks/useConnection'
import ProfileEditorDialog from '../components/account/ProfileEditorDialog'
import PasskeySection from '../components/account/PasskeySection'
import PaymentDetailsDialog from '../components/account/PaymentDetailsDialog'
import ReadingPage from '../components/layout/ReadingPage'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import Section from '../components/layout/Section'
import Button from '../components/controls/Button'
import ChoiceGroup from '../components/controls/ChoiceGroup'
import TextLink from '../components/controls/TextLink'
import EmailAction from '../components/controls/EmailAction'
import '../styles/activity.css'

const SEO = staticSeo('/my-activity')

const INTERNAL_PAYMENT_ACTIONS = new Set([
    'order_created',
    'reconciliation_started',
    'user_email_sent',
    'admin_email_sent',
    'pdf_generated',
    'receipt_downloaded',
])

const normalizeTab = (value) => {
    const tab = String(value || '').trim().toLowerCase()
    if (['payments', 'bookings'].includes(tab)) return 'payments'
    if (['sign-ins', 'logins', 'login', 'login-activity'].includes(tab)) return 'sign-ins'
    if (['activity', 'blog-likes', 'supports', 'blog'].includes(tab)) return 'activity'
    return 'overview'
}

const formatDateTime = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Not available'
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

const formatDate = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Not available'
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const timestamp = (entry) => {
    const date = new Date(entry?.timestamp || entry?.createdAt || entry?.updatedAt || '')
    return Number.isNaN(date.getTime()) ? 0 : date.getTime()
}

const humanize = (value, fallback = 'Activity') => {
    const text = String(value || '').trim().replaceAll(/[_-]+/g, ' ')
    if (!text) return fallback
    return text.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const buildPaymentCards = (events) => {
    const groups = new Map()
    events.forEach((event) => {
        if (String(event?.domain || '').toLowerCase() !== 'payment') return
        const actionType = String(event?.actionType || '').toLowerCase()
        if (INTERNAL_PAYMENT_ACTIONS.has(actionType)) return
        const key = String(event.orderId || event.transactionId || event.paymentId || event.id || '').trim()
        if (!key) return
        groups.set(key, [...(groups.get(key) || []), event])
    })

    return [...groups.entries()]
        .map(([orderId, group]) => {
            const sorted = [...group].sort((left, right) => {
                const rank = { payment_success: 3, payment_failed: 2, payment_record: 1 }
                return (rank[right.actionType] || 0) - (rank[left.actionType] || 0) || timestamp(right) - timestamp(left)
            })
            const item = sorted[0]
            const actionType = String(item.actionType || '').toLowerCase()
            const flow = String(item.flow || item.metadata?.flow || '').toLowerCase() === 'support' ? 'support' : 'service'
            const amountItem = sorted.find((entry) => Number(entry.amount) > 0)
            const status = actionType === 'payment_success' ? 'success' : actionType === 'payment_failed' ? 'failed' : item.status || 'pending'
            return {
                ...item,
                id: `payment:${orderId}`,
                cardType: 'payment',
                orderId,
                transactionId: String(item.transactionId || item.paymentId || orderId),
                paymentId: String(item.paymentId || sorted.find((entry) => entry.paymentId)?.paymentId || ''),
                amount: Number(amountItem?.amount || 0),
                flow,
                status,
                title: flow === 'support'
                    ? status === 'success' ? 'Support contribution' : 'Support payment'
                    : String(item.title || 'Service booking'),
            }
        })
        .sort((left, right) => timestamp(right) - timestamp(left))
}

const buildSignIns = (events) => events
    .filter((event) => String(event?.domain || '').toLowerCase() === 'auth')
    .filter((event) => String(event?.actionType || '').toLowerCase() === 'login_success')
    .map((event) => ({
        ...event,
        id: `login:${event.id}`,
        cardType: 'login',
        title: event.metadata?.provider === 'passkey' ? 'Passkey sign-in' : event.metadata?.isNewUser ? 'First Google sign-in' : 'Google sign-in',
        status: 'success',
    }))
    .sort((left, right) => timestamp(right) - timestamp(left))

// Added and removed passkeys, so one you didn't add stands out (D-256).
const buildPasskeyChanges = (events) => events
    .filter((event) => ['passkey_added', 'passkey_removed'].includes(String(event?.actionType || '').toLowerCase()))
    .map((event) => ({ ...event, id: `passkey:${event.id}`, cardType: 'passkey', status: 'success' }))

const buildBlogActivity = (supports) => (Array.isArray(supports) ? supports : [])
    .map((support, index) => {
        const blog = support.blog || support.blogSnapshot || {}
        return {
            id: `blog:${support.id || blog.slug || index}`,
            cardType: 'blog',
            status: 'success',
            timestamp: support.createdAt || support.updatedAt,
            title: blog.title || 'Supported blog post',
            metadata: { slug: blog.slug || '', supportCount: Number(blog.supportCount || 0) },
        }
    })
    .sort((left, right) => timestamp(right) - timestamp(left))

const initialsFor = (name) => String(name || 'User')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())

const formatAmount = (value) => `INR ${Number(value || 0).toLocaleString('en-IN')}`

const flowLabel = (flow) => (flow === 'support' ? 'Support contribution' : 'Service booking')

function ProfileImage({ user }) {
    const [failed, setFailed] = useState(false)
    useEffect(() => setFailed(false), [user?.picture])
    if (user?.picture && !failed) {
        return <img src={user.picture} alt={`${user.name || 'User'} profile`} onError={() => setFailed(true)} referrerPolicy="no-referrer" className="ac-avatar" />
    }
    return <div aria-label={`${user?.name || 'User'} initials`} className="ac-avatar ac-avatar--initials">{initialsFor(user?.name)}</div>
}

ProfileImage.propTypes = {
    user: PropTypes.shape({ name: PropTypes.string, picture: PropTypes.string }),
}

const Status = ({ value }) => (
    <span className={value === 'failed' ? 'ac-failed' : undefined}>{humanize(value, 'Pending')}</span>
)

Status.propTypes = { value: PropTypes.string }

const ActionButton = ({ children, ...rest }) => (
    <button type="button" className="ds-text-link ac-act" {...rest}>{children}</button>
)

ActionButton.propTypes = { children: PropTypes.node.isRequired }

const EmptyState = ({ title, body, action }) => (
    <div className="ac-empty">
        <p className="rd-title">{title}</p>
        <p className="rd-note">{body}</p>
        {action ? <p className="rd-note">{action}</p> : null}
    </div>
)

EmptyState.propTypes = {
    title: PropTypes.string.isRequired,
    body: PropTypes.string.isRequired,
    action: PropTypes.node,
}

const LoadingState = ({ slow }) => (
    <Page>
        <BackRow href="/" label="Home" />
        <div className="ds-inset" aria-busy="true">
            <p className={slow ? 'rd-note' : 'sr-only'} role="status">
                {slow ? 'Still loading your account. The server may be waking up, which can take up to a minute.' : 'Loading your account'}
            </p>
            <div className="ac-loading" aria-hidden="true">
                <span /><span /><span /><span /><span />
            </div>
        </div>
    </Page>
)

LoadingState.propTypes = { slow: PropTypes.bool }

function ActivityTimeline() {
    const { user, isLoading, isAuthenticated, openAuthDialog, refreshSession, sessionUnknown } = useAuth({ requireSession: true })
    const [searchParams, setSearchParams] = useSearchParams()
    const [timeline, setTimeline] = useState([])
    const [blogSupports, setBlogSupports] = useState([])
    const [isPageLoading, setIsPageLoading] = useState(true)
    const [pageError, setPageError] = useState('')
    const [supportsError, setSupportsError] = useState('')
    const [hasLoaded, setHasLoaded] = useState(false)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [paymentFilter, setPaymentFilter] = useState('all')
    const [selectedPayment, setSelectedPayment] = useState(null)
    const [downloadingId, setDownloadingId] = useState('')
    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const editButtonRef = useRef(null)
    const trackedViewRef = useRef('')
    const panelId = useId()

    const activeTab = normalizeTab(searchParams.get('tab'))

    useSEO({
        ...SEO,
    })

    // `refresh` keeps what is on screen while it asks again.
    const loadData = useCallback(async ({ refresh = false } = {}) => {
        if (!isAuthenticated) {
            setTimeline([])
            setBlogSupports([])
            setHasLoaded(false)
            setIsPageLoading(false)
            return
        }
        if (refresh) setIsRefreshing(true)
        else setIsPageLoading(true)
        const [activityResult, supportsResult] = await Promise.allSettled([
            fetchMyActivityTimeline({ limit: 120 }),
            fetchMySupports(),
        ])
        if (activityResult.status === 'fulfilled') {
            setTimeline(Array.isArray(activityResult.value?.items) ? activityResult.value.items : [])
            setPageError('')
            setHasLoaded(true)
        } else {
            setPageError(activityResult.reason?.message || 'Unable to load account activity right now.')
        }
        if (supportsResult.status === 'fulfilled') {
            setBlogSupports(Array.isArray(supportsResult.value?.items) ? supportsResult.value.items : [])
        }
        setSupportsError(supportsResult.reason?.message || '')
        setIsPageLoading(false)
        setIsRefreshing(false)
    }, [isAuthenticated])

    useEffect(() => {
        if (!isLoading) void loadData()
    }, [isLoading, loadData])

    useEffect(() => {
        if (!isAuthenticated || trackedViewRef.current === activeTab) return
        trackedViewRef.current = activeTab
        void trackEvent('activity_page_view', { tab: activeTab })
    }, [activeTab, isAuthenticated])

    const activity = useMemo(() => {
        const payments = buildPaymentCards(timeline)
        const signIns = buildSignIns(timeline)
        const blogs = buildBlogActivity(blogSupports)
        const all = [...payments, ...signIns, ...buildPasskeyChanges(timeline), ...blogs].sort((left, right) => timestamp(right) - timestamp(left))
        return { payments, signIns, blogs, all }
    }, [blogSupports, timeline])

    const visiblePayments = useMemo(() => paymentFilter === 'all'
        ? activity.payments
        : activity.payments.filter((payment) => payment.status === paymentFilter), [activity.payments, paymentFilter])

    const stats = useMemo(() => ({
        payments: activity.payments.length,
        receipts: activity.payments.filter((payment) => payment.status === 'success' && payment.metadata?.receiptNumber).length,
        support: activity.payments.filter((payment) => payment.flow === 'support' && payment.status === 'success').reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
        signIns: activity.signIns.length,
    }), [activity])

    const setTab = (tab) => {
        const params = new URLSearchParams(searchParams)
        if (tab === 'overview') params.delete('tab')
        else params.set('tab', tab)
        setSearchParams(params, { replace: true })
    }

    const waiting = isLoading || isPageLoading || (isAuthenticated && !hasLoaded && !pageError)
    const slow = useSlow(waiting)
    const reload = () => (isAuthenticated ? loadData({ refresh: hasLoaded }) : refreshSession())
    useReloadWhenOnline(Boolean(pageError || supportsError || (sessionUnknown && !isAuthenticated)), reload)

    const downloadReceipt = async (payment) => {
        if (!payment?.transactionId || downloadingId) return
        setDownloadingId(payment.transactionId)
        try {
            const blob = await fetchPaymentReceipt(payment.transactionId)
            const url = URL.createObjectURL(blob)
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = `payment-receipt-${payment.metadata?.receiptNumber || payment.transactionId}.pdf`
            document.body.appendChild(anchor)
            anchor.click()
            anchor.remove()
            URL.revokeObjectURL(url)
            void trackEvent('receipt_downloaded', { transaction_id: payment.transactionId })
            toast.success('Receipt downloaded')
        } catch (error) {
            toast.error(error?.message || 'Unable to download receipt')
        } finally {
            setDownloadingId('')
        }
    }

    if (waiting) return <LoadingState slow={slow} />

    // Nothing arrived: an empty account would read as "no payments".
    if (isAuthenticated ? !hasLoaded : sessionUnknown) {
        return (
            <ReadingPage
                head={{
                    rail: ['Account'],
                    title: 'Your account can’t be loaded yet',
                    lede: `${(isAuthenticated && pageError) || 'The server isn’t answering right now.'} Your payments and receipts are safe.`,
                }}
                alert
                actions={<Button kind="solid" onClick={() => void reload()}>Try again</Button>}
            >
                {null}
            </ReadingPage>
        )
    }

    if (!isAuthenticated) {
        return (
            <ReadingPage
                head={{
                    rail: ['Account'],
                    title: 'Your private account area',
                    lede: 'Sign in with Google to manage your profile and view payments, receipts, and account activity.',
                }}
                actions={<Button kind="solid" onClick={() => openAuthDialog({ reason: 'activity' })}>Sign in with Google</Button>}
            >
                {null}
            </ReadingPage>
        )
    }

    const tabs = [
        { key: 'overview', label: 'Overview', count: null },
        { key: 'payments', label: 'Payments', count: activity.payments.length },
        { key: 'sign-ins', label: 'Sign-ins', count: activity.signIns.length },
        { key: 'activity', label: 'Activity', count: activity.all.length },
    ]

    const paymentFilters = [
        { key: 'all', label: 'All', count: activity.payments.length },
        { key: 'success', label: 'Success', count: activity.payments.filter((payment) => payment.status === 'success').length },
        { key: 'failed', label: 'Failed', count: activity.payments.filter((payment) => payment.status === 'failed').length },
    ]

    const kindFor = (item) => {
        if (item.cardType === 'payment') return flowLabel(item.flow)
        if (item.cardType === 'login') return item.metadata?.provider === 'passkey' ? 'Passkey sign-in' : 'Google sign-in'
        if (item.cardType === 'passkey') return 'Account security'
        return 'Blog support'
    }

    const row = (key, time, body) => (
        <li key={key} className="rd-row">
            <p className="rd-label">{time}</p>
            <div>{body}</div>
        </li>
    )

    const renderActivityRow = (item) => row(item.id, formatDateTime(item.timestamp), (
        <>
            <p className="rd-title">{item.title}</p>
            <p className="rd-note">{kindFor(item)}, <Status value={item.status || 'success'} /></p>
        </>
    ))

    return (
        <ReadingPage
            head={{ rail: ['Account', 'Google account'], title: user.name, lede: user.bio || 'Add a short bio so your account feels like yours.' }}
            actions={(
                <>
                    <ProfileImage user={user} />
                    <Button ref={editButtonRef} onClick={() => setIsEditingProfile(true)}>Edit profile</Button>
                </>
            )}
        >
            <Section id="profile" label="Profile">
                <dl className="rd-rows ds-inset">
                    <div className="rd-row"><dt className="rd-label">Email</dt><dd className="ac-value">{user.email}</dd></div>
                    {user.location ? <div className="rd-row"><dt className="rd-label">Location</dt><dd className="ac-value">{user.location}</dd></div> : null}
                    {user.website ? <div className="rd-row"><dt className="rd-label">Website</dt><dd className="ac-value"><TextLink href={user.website} external>Website</TextLink></dd></div> : null}
                    <div className="rd-row"><dt className="rd-label">Member since</dt><dd className="ac-value">{formatDate(user.createdAt)}</dd></div>
                    <div className="rd-row"><dt className="rd-label">Last sign-in</dt><dd className="ac-value">{formatDateTime(user.lastLoginAt)}</dd></div>
                </dl>
            </Section>

            <PasskeySection onChange={() => void loadData({ refresh: true })} />

            <Section id="summary" label="Summary">
                <dl className="ac-stats ds-inset">
                    {[
                        ['Payments', stats.payments],
                        ['Receipts', stats.receipts],
                        ['Support total', formatAmount(stats.support)],
                        ['Sign-ins', stats.signIns],
                    ].map(([label, value]) => (
                        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                </dl>
            </Section>

            <Section id="history" label="History">
                <div className="ds-inset ac-history">
                    <div className="ac-bar">
                        <div className="ds-filter" role="tablist" aria-label="Account sections">
                            {tabs.map(({ key, label, count }) => (
                                <button
                                    key={key}
                                    id={`${panelId}-tab-${key}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === key}
                                    aria-controls={panelId}
                                    onClick={() => setTab(key)}
                                >
                                    {label}
                                    {count === null ? null : <span>{count}</span>}
                                </button>
                            ))}
                        </div>
                        <ActionButton onClick={() => { if (!isRefreshing) void loadData({ refresh: true }) }} aria-disabled={isRefreshing || undefined}>{isRefreshing ? 'Refreshing…' : 'Refresh'}</ActionButton>
                    </div>

                    {pageError ? <p role="alert" className="ds-form__message ds-form__error">{pageError} What you see below is from the last successful load.</p> : null}

                    <div role="tabpanel" id={panelId} aria-labelledby={`${panelId}-tab-${activeTab}`} className="ac-panel">
                        {activeTab === 'overview' ? (
                            <>
                                <div>
                                    <div className="ac-block-head">
                                        <h3 className="rd-title">Latest activity</h3>
                                        {activity.all.length ? <ActionButton onClick={() => setTab('activity')}>View all</ActionButton> : null}
                                    </div>
                                    {activity.all.length
                                        ? <ul className="rd-rows">{activity.all.slice(0, 5).map(renderActivityRow)}</ul>
                                        : <EmptyState title="No activity yet" body="Your latest payments, sign-ins, and blog activity will appear here." />}
                                </div>

                                <div>
                                    <div className="ac-block-head"><h3 className="rd-title">Supported posts</h3></div>
                                    {supportsError && !activity.blogs.length ? (
                                        <EmptyState
                                            title="Supported posts couldn’t be loaded"
                                            body={supportsError}
                                            action={<ActionButton onClick={() => void loadData({ refresh: true })}>Try again</ActionButton>}
                                        />
                                    ) : activity.blogs.length ? (
                                        <ul className="rd-rows">
                                            {activity.blogs.map((item) => row(item.id, formatDate(item.timestamp), (
                                                <p className="rd-title">
                                                    {item.metadata?.slug
                                                        ? <TextLink href={`/blog/${item.metadata.slug}`}>{item.title}</TextLink>
                                                        : item.title}
                                                </p>
                                            )))}
                                        </ul>
                                    ) : (
                                        <EmptyState
                                            title="No supported posts yet"
                                            body="Blog posts you support will appear here."
                                            action={<TextLink href="/blog">Read the blog</TextLink>}
                                        />
                                    )}
                                </div>

                                <div>
                                    <div className="ac-block-head"><h3 className="rd-title">Quick actions</h3></div>
                                    <ul className="ac-links">
                                        <li><TextLink href="/services">Explore services</TextLink></li>
                                        <li><ActionButton onClick={() => setTab('payments')}>View receipts</ActionButton></li>
                                        <li><EmailAction label="Email about a payment" subject="Payment help" /></li>
                                    </ul>
                                </div>
                            </>
                        ) : null}

                        {activeTab === 'payments' ? (
                            <div>
                                <ChoiceGroup
                                    label="Status"
                                    options={paymentFilters.map(({ key, label, count }) => ({ value: key, label, count }))}
                                    value={paymentFilter}
                                    onChange={setPaymentFilter}
                                />
                                {visiblePayments.length ? (
                                    <ul className="rd-rows ac-payments">
                                        {visiblePayments.map((payment) => row(payment.id, formatDateTime(payment.timestamp), (
                                            <>
                                                <p className="ac-payment">
                                                    <span className="rd-title">{payment.title}</span>
                                                    <span className="ac-amount">{formatAmount(payment.amount)}</span>
                                                </p>
                                                <p className="rd-note">{flowLabel(payment.flow)}, <Status value={payment.status} /></p>
                                                <p className="ac-actions">
                                                    <ActionButton onClick={() => setSelectedPayment(payment)} aria-label={`View details for ${payment.title}`}>Details</ActionButton>
                                                    {payment.status === 'success' && payment.metadata?.receiptNumber ? (
                                                        <ActionButton onClick={() => void downloadReceipt(payment)} disabled={Boolean(downloadingId)} aria-label={`Download receipt for ${payment.title}`}>
                                                            {downloadingId === payment.transactionId ? 'Preparing receipt...' : 'Download receipt'}
                                                        </ActionButton>
                                                    ) : null}
                                                </p>
                                            </>
                                        )))}
                                    </ul>
                                ) : paymentFilter === 'all' ? (
                                    <EmptyState
                                        title="No payments yet"
                                        body="You'll find your booking and support receipts here after your first payment."
                                        action={<TextLink href="/services">Explore services</TextLink>}
                                    />
                                ) : (
                                    <EmptyState title={`No ${paymentFilter} payments`} body="Choose All to see every payment on your account." />
                                )}
                            </div>
                        ) : null}

                        {activeTab === 'sign-ins' ? (
                            activity.signIns.length ? (
                                <ul className="rd-rows">
                                    {activity.signIns.map((item) => row(item.id, formatDateTime(item.timestamp), (
                                        <>
                                            <p className="rd-title">{item.title}</p>
                                            <p className="rd-note">Google, <Status value="success" /></p>
                                        </>
                                    )))}
                                </ul>
                            ) : <EmptyState title="No sign-ins found" body="Successful Google sign-ins will appear here as your account history grows." />
                        ) : null}

                        {activeTab === 'activity' ? (
                            activity.all.length
                                ? <ul className="rd-rows">{activity.all.map(renderActivityRow)}</ul>
                                : <EmptyState title="No account activity yet" body="Payments, sign-ins, and supported blog posts will appear here." />
                        ) : null}
                    </div>
                </div>
            </Section>

            <ProfileEditorDialog isOpen={isEditingProfile} onClose={() => setIsEditingProfile(false)} openerRef={editButtonRef} />
            <PaymentDetailsDialog payment={selectedPayment} onClose={() => setSelectedPayment(null)} onDownload={downloadReceipt} isDownloading={Boolean(downloadingId)} />
        </ReadingPage>
    )
}

export default ActivityTimeline
