import { API_BASE as API_URL } from './apiBase'
const AUTH_REQUEST_TIMEOUT_MS = 12000

let cachedAuthConfigPromise = null

export class AuthApiError extends Error {
    constructor(message, { code = '', status = 0 } = {}) {
        super(message)
        this.name = 'AuthApiError'
        this.code = code
        this.status = status
    }
}

const parseJsonSafe = async (response) => {
    try {
        return await response.json()
    } catch {
        return null
    }
}

const requestAuthApi = async (endpoint, { timeoutMs = AUTH_REQUEST_TIMEOUT_MS, ...options } = {}) => {
    const controller = new AbortController()
    const timeoutId = globalThis.setTimeout(() => controller.abort('timeout'), timeoutMs)
    const externalSignal = options.signal
    const abortFromExternalSignal = () => controller.abort(externalSignal.reason)

    if (externalSignal?.aborted) abortFromExternalSignal()
    else externalSignal?.addEventListener('abort', abortFromExternalSignal, { once: true })

    const resolvedHeaders = { ...(options.headers || {}) }
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
    if (options.body && !isFormData && !resolvedHeaders['Content-Type']) {
        resolvedHeaders['Content-Type'] = 'application/json'
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            credentials: 'include',
            headers: resolvedHeaders,
            signal: controller.signal,
        })
        const payload = await parseJsonSafe(response)

        if (!response.ok || !payload?.success) {
            throw new AuthApiError(payload?.message || 'Authentication request failed', {
                code: payload?.code || '',
                status: response.status,
            })
        }

        return payload.data || {}
    } catch (error) {
        if (controller.signal.aborted && !externalSignal?.aborted) {
            throw new AuthApiError('Authentication request timed out. Please try again.', {
                code: 'AUTH_TIMEOUT',
            })
        }
        throw error
    } finally {
        clearTimeout(timeoutId)
        externalSignal?.removeEventListener('abort', abortFromExternalSignal)
    }
}

export const fetchCurrentSession = (options = {}) =>
    requestAuthApi('/api/auth/me', { method: 'GET', ...options })

// Single-use and bound to this browser by an HttpOnly cookie (D-190).
export const fetchGoogleNonce = (options = {}) =>
    requestAuthApi('/api/auth/google/nonce', {
        method: 'POST',
        body: JSON.stringify({}),
        ...options,
    })

/** /login (D-194): sets the attempt cookie and answers with Google's sign-in URL. */
export const startGoogleLogin = ({ offers = false } = {}, options = {}) =>
    requestAuthApi('/api/auth/google/start', {
        method: 'POST',
        body: JSON.stringify({ offers }),
        timeoutMs: 58000, // a sleeping server can take most of a minute
        ...options,
    })

export const signInWithGoogleCredential = ({ credential, selectBy = '', loginEventId = '' }, options = {}) =>
    requestAuthApi('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential, selectBy, loginEventId }),
        ...options,
    })

export const fetchPublicAuthConfig = async ({ forceRefresh = false } = {}) => {
    if (forceRefresh) cachedAuthConfigPromise = null
    if (!cachedAuthConfigPromise) {
        cachedAuthConfigPromise = requestAuthApi('/api/auth/config', { method: 'GET' }).catch((error) => {
            cachedAuthConfigPromise = null
            throw error
        })
    }
    return cachedAuthConfigPromise
}

export const resetPublicAuthConfig = () => {
    cachedAuthConfigPromise = null
}

export const logoutSession = (options = {}) =>
    requestAuthApi('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({}),
        ...options,
    })

export const fetchAuthProfile = (options = {}) =>
    requestAuthApi('/api/auth/profile', { method: 'GET', ...options })

export const updateAuthProfile = (payload, options = {}) =>
    requestAuthApi('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload || {}),
        ...options,
    })

export const uploadAuthAvatar = (file, options = {}) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return requestAuthApi('/api/auth/profile/avatar', {
        method: 'POST',
        body: formData,
        ...options,
    })
}

export const deleteAuthAvatar = (options = {}) =>
    requestAuthApi('/api/auth/profile/avatar', {
        method: 'DELETE',
        ...options,
    })
