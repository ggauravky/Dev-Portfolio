// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { Component } from 'react'
import Button from './controls/Button'
import Page from './layout/Page'
import { isChunkError, isLeaving, reloadOnce } from '../lib/chunkRecovery'

class ErrorBoundary extends Component {
    constructor(props) {
        super(props)
        this.state = { hasError: false, missing: false, error: null, errorInfo: null }
    }

    static getDerivedStateFromError(error) {
        // `missing`: the page's own file couldn't be fetched; nothing is broken.
        return { hasError: true, missing: isChunkError(error) }
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo)
        this.setState({
            error: error,
            errorInfo: errorInfo
        })
        if (!isChunkError(error)) return
        // An old tab after a deploy: get the current build, once (D-237).
        if (reloadOnce()) return
        // Offline: open the page once the connection is back (a moment later: the
        // event comes before requests really work).
        this.onOnline = () => window.setTimeout(() => window.location.reload(), 1000)
        if (navigator.onLine === false) window.addEventListener('online', this.onOnline, { once: true })
    }

    componentWillUnmount() {
        if (this.onOnline) window.removeEventListener('online', this.onOnline)
    }

    render() {
        // On the way out: keep quiet, the next page is coming.
        if (this.state.missing && isLeaving()) return null
        if (this.state.hasError) {
            const { missing } = this.state
            const offline = missing && navigator.onLine === false
            // v2 (P6): same layout as the 404 page; plain links/buttons so it
            // still renders if the router itself is what failed.
            return (
                <Page variant="centered">
                    <header className="ds-page-head ds-inset">
                        <p className="ds-page-head__count">{offline ? 'Offline' : 'Error'}</p>
                        <h1>{offline ? 'This page isn’t loaded yet' : missing ? 'This page didn’t load' : 'Something broke'}</h1>
                        <p className="ds-page-head__lead">
                            {offline ? 'You’re offline. It opens by itself once you’re connected again.'
                                : missing ? 'Its files couldn’t be reached. Check your connection, then reload.'
                                    : 'This page hit an unexpected error. Reloading usually fixes it.'}
                        </p>
                        <div className="eb-actions">
                            <Button kind="solid" onClick={() => window.location.reload()}>Reload page</Button>
                            <Button href="/">Home</Button>
                        </div>
                        {import.meta.env.DEV && this.state.error && (
                            <details className="eb-details">
                                <summary>Error details (development only)</summary>
                                <pre>
                                    {this.state.error.toString()}
                                    {'\n\n'}
                                    {this.state.errorInfo?.componentStack}
                                </pre>
                            </details>
                        )}
                    </header>
                </Page>
            )
        }

        return this.props.children
    }
}

export default ErrorBoundary
