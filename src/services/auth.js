import { API_BASE as API_URL } from './apiBase'
import { COLD_START_MS, requestData } from '../lib/request'

const AUTH_REQUEST_TIMEOUT_MS = 12000

let cachedAuthConfigPromise = null

const requestAuthApi = (endpoint, { timeoutMs = AUTH_REQUEST_TIMEOUT_MS, headers, ...options } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
    return requestData(`${API_URL}${endpoint}`, {
        ...options,
        timeoutMs,
        credentials: 'include',
        headers: { ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}), ...headers },
    })
}

export const fetchCurrentSession = (options = {}) =>
    requestAuthApi('/api/auth/me', { method: 'GET', ...options })

// Single-use and bound to this browser by an HttpOnly cookie (D-190).
export const fetchGoogleNonce = (options = {}) =>
    requestAuthApi('/api/auth/google/nonce', {
        method: 'POST',
        body: JSON.stringify({}),
        timeoutMs: COLD_START_MS,
        ...options,
    })

/** /login (D-194): sets the attempt cookie and answers with Google's sign-in URL. */
export const startGoogleLogin = ({ offers = false } = {}, options = {}) =>
    requestAuthApi('/api/auth/google/start', {
        method: 'POST',
        body: JSON.stringify({ offers }),
        timeoutMs: COLD_START_MS,
        ...options,
    })

export const signInWithGoogleCredential = ({ credential, selectBy = '', loginEventId = '' }, options = {}) =>
    requestAuthApi('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential, selectBy, loginEventId }),
        timeoutMs: COLD_START_MS,
        ...options,
    })

export const fetchPublicAuthConfig = async ({ forceRefresh = false } = {}) => {
    if (forceRefresh) cachedAuthConfigPromise = null
    if (!cachedAuthConfigPromise) {
        cachedAuthConfigPromise = requestAuthApi('/api/auth/config', { method: 'GET', timeoutMs: COLD_START_MS }).catch((error) => {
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
        timeoutMs: COLD_START_MS,
        ...options,
    })

export const uploadAuthAvatar = (file, options = {}) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return requestAuthApi('/api/auth/profile/avatar', {
        method: 'POST',
        body: formData,
        timeoutMs: COLD_START_MS,
        ...options,
    })
}

export const deleteAuthAvatar = (options = {}) =>
    requestAuthApi('/api/auth/profile/avatar', {
        method: 'DELETE',
        timeoutMs: COLD_START_MS,
        ...options,
    })
