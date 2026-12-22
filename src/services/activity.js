import { API_BASE as API_URL } from './apiBase'
import { requestData } from '../lib/request'

export const fetchMyActivityTimeline = async ({ cursor = '', limit = 100 } = {}) => {
    const query = new URLSearchParams()

    if (cursor) {
        query.set('cursor', String(cursor).trim())
    }

    if (limit) {
        query.set('limit', String(limit))
    }

    const queryString = query.toString()
    const endpoint = queryString
        ? `${API_URL}/api/activity/my?${queryString}`
        : `${API_URL}/api/activity/my`

    return requestData(endpoint, { credentials: 'include' })
}
