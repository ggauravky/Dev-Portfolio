// Google sign-in client: nonce handling, One Tap moments and prompt pauses (D-190).
import assert from 'node:assert/strict'
import test from 'node:test'
import * as identity from '../src/services/googleIdentity.js'
import * as policy from '../src/lib/oneTapPolicy.js'

const DAY = 24 * 60 * 60 * 1000

const fakeGoogle = () => {
    const calls = { initialize: [], cancel: 0, moment: null }
    globalThis.document = {}
    globalThis.window = {
        google: { accounts: { id: {
            initialize: (config) => calls.initialize.push(config),
            prompt: (listener) => { calls.moment = listener },
            cancel: () => { calls.cancel += 1 },
        } } },
    }
    return calls
}

const nonceSource = (expiresInSeconds = 600) => {
    let count = 0
    return async () => ({ nonce: `nonce-${++count}`, expiresInSeconds })
}

const skipped = { isSkippedMoment: () => true, isDismissedMoment: () => false }
const dismissed = (reason) => ({ isSkippedMoment: () => false, isDismissedMoment: () => true, getDismissedReason: () => reason })

test.beforeEach(() => {
    identity._resetGoogleIdentityForTests()
    const store = new Map()
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
    })
    policy.resetOneTapDismissals()
})

test('the button and One Tap share one nonce until it is used, then get a new one', async () => {
    const google = fakeGoogle()
    const getNonce = nonceSource()
    const seen = []
    const options = { clientId: 'client', getNonce, onCredential: (response) => seen.push(response.credential) }

    await Promise.all([identity.initializeGoogleIdentity(options), identity.initializeGoogleIdentity(options)])
    await identity.initializeGoogleIdentity(options)
    assert.deepEqual(google.initialize.map((config) => config.nonce), ['nonce-1'])

    google.initialize[0].callback({ credential: 'token' })
    assert.deepEqual(seen, ['token'])
    await identity.initializeGoogleIdentity(options)
    assert.deepEqual(google.initialize.map((config) => config.nonce), ['nonce-1', 'nonce-2'])
})

test('a nearly expired nonce is replaced', async () => {
    const google = fakeGoogle()
    const options = { clientId: 'client', getNonce: nonceSource(30), onCredential() {} }
    await identity.initializeGoogleIdentity(options)
    await identity.initializeGoogleIdentity(options)
    assert.equal(google.initialize.length, 2)
})

test('automatic sign-in is off on both surfaces', async () => {
    const google = fakeGoogle()
    await identity.initializeGoogleIdentity({ clientId: 'client', getNonce: nonceSource(), onCredential() {} })
    assert.equal(google.initialize[0].auto_select, false)
    assert.equal(google.initialize[0].button_auto_select, false)
})

test('a failed nonce request fails the attempt and can be retried', async () => {
    fakeGoogle()
    let fail = true
    const getNonce = async () => {
        if (fail) throw new Error('offline')
        return { nonce: 'n', expiresInSeconds: 600 }
    }
    const options = { clientId: 'client', getNonce, onCredential() {} }
    await assert.rejects(identity.initializeGoogleIdentity(options), /offline/)
    fail = false
    assert.ok((await identity.initializeGoogleIdentity(options)).api)
})

test('only a skipped prompt counts as a dismissal', async () => {
    const google = fakeGoogle()
    const { api } = await identity.initializeGoogleIdentity({ clientId: 'c', getNonce: nonceSource(), onCredential() {} })
    let count = 0
    const onDismiss = () => { count += 1 }

    identity.promptGoogleOneTap({ api, onDismiss })
    google.moment(dismissed('credential_returned'))
    google.moment(skipped)
    assert.equal(count, 0)

    identity.promptGoogleOneTap({ api, onDismiss })
    google.moment(skipped)
    google.moment(skipped)
    assert.equal(count, 1)

    const cancel = identity.promptGoogleOneTap({ api, onDismiss })
    cancel()
    google.moment(skipped)
    assert.equal(google.cancel, 1)
    assert.equal(count, 1, 'our own cancel is not a dismissal')
})

test('each dismissal pauses the prompt for longer: 1, 7, then 30 days', () => {
    let now = 1_800_000_000_000
    assert.equal(policy.canPromptOneTap(now), true)
    for (const days of [1, 7, 30, 30]) {
        policy.recordOneTapDismissal(now)
        assert.equal(policy.canPromptOneTap(now + days * DAY - 1), false)
        now += days * DAY
        assert.equal(policy.canPromptOneTap(now), true)
    }
    policy.resetOneTapDismissals()
    policy.recordOneTapDismissal(now)
    assert.equal(policy.canPromptOneTap(now + DAY), true, 'signing in resets the count')
})

test('logging out pauses the prompt for a day and never shortens a longer pause', () => {
    const now = 1_800_000_000_000
    policy.pauseOneTapAfterLogout(now)
    assert.equal(policy.canPromptOneTap(now + DAY - 1), false)
    assert.equal(policy.canPromptOneTap(now + DAY), true)

    policy.recordOneTapDismissal(now)
    policy.recordOneTapDismissal(now)
    policy.pauseOneTapAfterLogout(now)
    assert.equal(policy.canPromptOneTap(now + 2 * DAY), false)
})

test('a dismissal still holds when storage is blocked, and bad data is ignored', () => {
    const now = 1_800_000_000_000
    globalThis.localStorage.setItem('pf_one_tap', '{"until":"x"}')
    assert.equal(policy.canPromptOneTap(now), true)
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked') } })
    policy.recordOneTapDismissal(now)
    assert.equal(policy.canPromptOneTap(now + 1000), false)
})

test('closing the popup hands the credential back to the page’s own button', async () => {
    const calls = fakeGoogle()
    const got = []
    const getNonce = nonceSource()
    const page = () => got.push('page')
    const popup = () => got.push('popup')
    await identity.initializeGoogleIdentity({ clientId: 'c', getNonce, onCredential: page })
    await identity.initializeGoogleIdentity({ clientId: 'c', getNonce, onCredential: popup })
    const answer = () => calls.initialize.at(-1).callback({ credential: 'a' })
    answer()
    identity.clearGoogleCredentialHandler(popup)
    answer()
    identity.clearGoogleCredentialHandler(page)
    answer()
    assert.deepEqual(got, ['popup', 'page'])
})

test('Google’s button follows the theme and reports clicks', () => {
    const drawn = []
    const api = { renderButton: (_, options) => drawn.push(options) }
    const container = { replaceChildren() {} }
    const onClick = () => {}
    for (const theme of ['light', 'dark']) identity.renderGoogleSignInButton({ api, container, width: 300, theme, onClick })
    assert.deepEqual(drawn.map((o) => o.theme), ['outline', 'filled_black'])
    assert.equal(drawn[0].click_listener, onClick)
})
