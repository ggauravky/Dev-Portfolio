import { API_BASE as API_URL } from './apiBase'
import { requestData } from '../lib/request'

const requestSupportApi = (endpoint, options = {}) => requestData(`${API_URL}${endpoint}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
})

export const fetchSupportStatus = async (slug) => {
    const querySlug = encodeURIComponent(String(slug || '').trim())
    return requestSupportApi(`/api/blog/support-status?slug=${querySlug}`, {
        method: 'GET',
    })
}

export const fetchSupportCounts = async (slugs) => {
    const list = Array.isArray(slugs) ? slugs.filter(Boolean) : []
    const query = encodeURIComponent(list.join(','))

    return requestSupportApi(`/api/blog/support-counts?slugs=${query}`, {
        method: 'GET',
    })
}

export const supportBlogPost = async ({ slug }) => {
    return requestSupportApi('/api/blog/support', {
        method: 'POST',
        body: JSON.stringify({ slug }),
    })
}

export const fetchMySupports = async () => {
    return requestSupportApi('/api/blog/my-supports', {
        method: 'GET',
    })
}
