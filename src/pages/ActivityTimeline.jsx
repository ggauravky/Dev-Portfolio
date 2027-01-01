import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CreditCard, Heart, KeyRound, LogIn, LogOut, Pencil } from 'lucide-react'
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
import AccountTabs from '../components/account/AccountTabs'
import ActivityFeed from '../components/account/ActivityFeed'
import ProfileEditorDialog from '../components/account/ProfileEditorDialog'
import PasskeySection from '../components/account/PasskeySection'
import PaymentDetailsDialog from '../components/account/PaymentDetailsDialog'
import ReadingPage from '../components/layout/ReadingPage'
import BackRow from '../components/layout/BackRow'
import Page from '../components/layout/Page'
import Section from '../components/account/AccountSection'
import Button from '../components/controls/Button'
import FilterBar from '../components/controls/FilterBar'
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
    // Sign-ins had their own tab before; old links land where they are now.
    if (['security', 'passkeys', 'sign-ins', 'logins', 'login', 'login-activity'].includes(tab)) return 'security'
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

const EmptyState = ({ title, body }) => (
    <div className="ac-empty">
        <p className="rd-title">{title}</p>
        <p className="rd-note">{body}</p>
    </div>
)

EmptyState.propTypes = {
    title: PropTypes.string.isRequired,
    body: PropTypes.string.isRequired,
}

const LoadingState = ({ slow, leaving }) => (
    <Page>
        <BackRow href="/" label="Home" />
        <div className="ds-inset" aria-busy="true">
            <p className={slow || leaving ? 'rd-note' : 'sr-only'} role="status">
                {leaving ? 'Signing you out…' : slow ? 'Still loading your account. The server may be waking up, which can take up to a minute.' : 'Loading your account'}
            </p>
            <div className="ac-loading" aria-hidden="true">
                <span /><span /><span /><span /><span />
            </div>
        </div>
    </Page>
)

LoadingState.propTypes = { slow: PropTypes.bool, leaving: PropTypes.bool }

const ICONS = { payment: CreditCard, login: LogIn, passkey: KeyRound, blog: Heart }

const OPTIONAL = <span className="rd-note">Not added</span>

function ActivityTimeline() {
    const { user, isLoading, isAuthenticated, openAuthDialog, refreshSession, sessionUnknown, signOut } = useAuth({ requireSession: true })
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const [timeline, setTimeline] = useState([])
    const [blogSupports, setBlogSupports] = useState([])
    const [isPageLoading, setIsPageLoading] = useState(true)
    const [pageError, setPageError] = useState('')
    const [supportsError, setSupportsError] = useState('')
    const [hasLoaded, setHasLoaded] = useState(false)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [paymentFilter, setPaymentFilter] = useState('all')
    const [kindFilter, setKindFilter] = useState(() => (/^(blog|blog-likes|supports)$/i.test(searchParams.get('tab') || '') ? 'blog' : 'all'))
    const [isLeaving, setIsLeaving] = useState(false)
    const [selectedPayment, setSelectedPayment] = useState(null)
    const [downloadingId, setDownloadingId] = useState('')
    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const editButtonRef = useRef(null)
    const detailsEditRef = useRef(null)
    const openerRef = useRef(null)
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
        const newestFirst = (items) => items.sort((left, right) => timestamp(right) - timestamp(left))
        const security = newestFirst([...signIns, ...buildPasskeyChanges(timeline)])
        return { payments, signIns, blogs, security, all: newestFirst([...payments, ...security, ...blogs]) }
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

    const leave = async () => {
        setIsLeaving(true)
        // signOut explains its own failures.
        if (await signOut()) {
            toast.success('Signed out')
            navigate('/')
        } else {
            setIsLeaving(false)
        }
    }

    if (waiting || isLeaving) return <LoadingState slow={slow} leaving={isLeaving} />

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
        { key: 'overview', label: 'Overview' },
        { key: 'payments', label: 'Payments' },
        { key: 'activity', label: 'Activity' },
        { key: 'security', label: 'Security' },
    ]

    const paymentFilters = ['all', 'success', 'failed'].map((id) => ({
        id,
        label: humanize(id),
        count: id === 'all' ? undefined : activity.payments.filter((payment) => payment.status === id).length,
    }))

    const kinds = [
        { id: 'all', label: 'All' },
        { id: 'payments', label: 'Payments', count: activity.payments.length },
        { id: 'blog', label: 'Blog', count: activity.blogs.length },
        { id: 'security', label: 'Security', count: activity.security.length },
    ]
    // A filter with nothing left to show is not offered, so it can't stay chosen.
    const kind = kinds.find(({ id }) => id === kindFilter)?.count ? kindFilter : 'all'

    const toRow = (item) => {
        const common = { id: item.id, icon: ICONS[item.cardType], title: item.title, time: formatDateTime(item.timestamp) }
        if (item.cardType === 'payment') {
            return { ...common, note: <>{flowLabel(item.flow)}, <Status value={item.status} /></>, value: formatAmount(item.amount) }
        }
        if (item.cardType === 'blog') {
            return { ...common, note: 'You supported this post', title: item.metadata?.slug ? <TextLink href={`/blog/${item.metadata.slug}`}>{item.title}</TextLink> : item.title }
        }
        return common
    }

    const toPaymentRow = (payment) => ({
        ...toRow(payment),
        actions: (
            <>
                <ActionButton onClick={() => setSelectedPayment(payment)} aria-label={`View details for ${payment.title}`}>Details</ActionButton>
                {payment.status === 'success' && payment.metadata?.receiptNumber ? (
                    <ActionButton onClick={() => void downloadReceipt(payment)} disabled={Boolean(downloadingId)} aria-label={`Download receipt for ${payment.title}`}>
                        {downloadingId === payment.transactionId ? 'Preparing receipt…' : 'Download receipt'}
                    </ActionButton>
                ) : null}
            </>
        ),
    })

    const editProfile = (button) => {
        openerRef.current = button.current
        setIsEditingProfile(true)
    }

    const refresh = (
        <ActionButton onClick={() => { if (!isRefreshing) void loadData({ refresh: true }) }} aria-disabled={isRefreshing || undefined}>
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
        </ActionButton>
    )

    const details = [
        ['Bio', user.bio || OPTIONAL],
        ['Location', user.location || OPTIONAL],
        ['Website', user.website ? <TextLink key="website" href={user.website} external>{user.website.replace(/^https?:\/\/(www\.)?|\/$/g, '')}</TextLink> : OPTIONAL],
        ['Offer emails', user.offersOptIn ? 'On' : 'Off'],
        ['Member since', formatDate(user.createdAt)],
        ['Last sign-in', formatDateTime(user.lastLoginAt)],
    ]

    const panels = {
        overview: () => (
            <>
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
                <Section id="profile" label="Profile" action={<button type="button" ref={detailsEditRef} className="ds-text-link ac-act" aria-label="Edit profile details" onClick={() => editProfile(detailsEditRef)}>Edit</button>}>
                    <dl className="ac-details ds-inset">
                        {details.map(([label, value]) => <div key={label}><dt className="rd-label">{label}</dt><dd className="ac-value">{value}</dd></div>)}
                    </dl>
                </Section>
                <Section id="latest" label="Latest activity" action={activity.all.length > 4 ? <ActionButton aria-label="View all activity" onClick={() => setTab('activity')}>View all</ActionButton> : undefined}>
                    <div className="ds-inset">
                        {activity.all.length
                            ? <ActivityFeed items={activity.all.slice(0, 4).map(toRow)} />
                            : <EmptyState title="No activity yet" body="Your latest payments, sign-ins, and blog activity will appear here." />}
                    </div>
                </Section>
            </>
        ),
        payments: () => (
            <Section id="payments" label="Payments and receipts" action={refresh}>
                <div className="ds-inset">
                    {activity.payments.length ? (
                        <>
                            <div className="ac-filter"><FilterBar label="Payment status" options={paymentFilters} value={paymentFilter} onChange={setPaymentFilter} /></div>
                            {visiblePayments.length
                                ? <ActivityFeed key={paymentFilter} items={visiblePayments.map(toPaymentRow)} />
                                : <EmptyState title={`No ${paymentFilter} payments`} body="Choose All to see every payment on your account." />}
                        </>
                    ) : <EmptyState title="No payments yet" body="You’ll find your booking and support receipts here after your first payment." />}
                    <ul className="ac-links">
                        <li><TextLink href="/services">Explore services</TextLink></li>
                        <li><EmailAction label="Email about a payment" subject="Payment help" /></li>
                    </ul>
                </div>
            </Section>
        ),
        activity: () => (
            <Section id="history" label="All activity" action={refresh}>
                <div className="ds-inset">
                    {supportsError ? (
                        <p role="alert" className="ds-form__message ds-form__error ac-notice">Supported posts couldn’t be loaded. {supportsError}</p>
                    ) : null}
                    {activity.all.length ? (
                        <>
                            <div className="ac-filter"><FilterBar label="Kind of activity" options={kinds} value={kind} onChange={setKindFilter} /></div>
                            <ActivityFeed key={kind} items={(kind === 'all' ? activity.all : activity[kind === 'blog' ? 'blogs' : kind]).map(toRow)} />
                        </>
                    ) : <EmptyState title="No account activity yet" body="Payments, sign-ins, and supported blog posts will appear here." />}
                    {activity.blogs.length || supportsError ? null : (
                        <p className="rd-note ac-links">Blog posts you support appear here too. <TextLink href="/blog">Read the blog</TextLink></p>
                    )}
                </div>
            </Section>
        ),
        security: () => (
            <>
                <PasskeySection onChange={() => void loadData({ refresh: true })} />
                <Section id="sign-ins" label="Recent sign-ins and changes" action={refresh}>
                    <div className="ds-inset ac-history">
                        {activity.security.length
                            ? <ActivityFeed items={activity.security.map(toRow)} step={5} />
                            : <EmptyState title="No sign-ins found" body="Your sign-ins will appear here as your account history grows." />}
                    </div>
                </Section>
            </>
        ),
    }

    return (
        <Page>
            <BackRow href="/" label="Home" />
            <header className="ds-page-head ds-inset ac-head">
                <ProfileImage user={user} />
                <div>
                    <h1>{user.name}</h1>
                    <p className="ac-head__email">{user.email}</p>
                </div>
                <div className="ac-head__actions">
                    <Button ref={editButtonRef} icon={Pencil} onClick={() => editProfile(editButtonRef)}>Edit profile</Button>
                    <Button icon={LogOut} onClick={() => void leave()}>Sign out</Button>
                </div>
            </header>

            <AccountTabs id={panelId} tabs={tabs} value={activeTab} onChange={setTab}>
                {pageError ? <p role="alert" className="ds-form__message ds-form__error ds-inset ac-notice">{pageError} What you see below is from the last successful load.</p> : null}
                {panels[activeTab]()}
            </AccountTabs>

            <ProfileEditorDialog isOpen={isEditingProfile} onClose={() => setIsEditingProfile(false)} openerRef={openerRef} />
            <PaymentDetailsDialog payment={selectedPayment} onClose={() => setSelectedPayment(null)} onDownload={downloadReceipt} isDownloading={Boolean(downloadingId)} />
        </Page>
    )
}

export default ActivityTimeline
