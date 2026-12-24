// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// A part the page can do without: the Ask button, the search dialog, a skill's
// preview card (D-237). If it fails, or its file can't be fetched, only it goes
// missing; without this the whole app would unmount to a blank page.

import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; onFail?: () => void }

export default class Optional extends Component<Props, { failed: boolean }> {
    state = { failed: false }

    static getDerivedStateFromError() {
        return { failed: true }
    }

    componentDidCatch(error: unknown) {
        console.error('An optional part failed:', error)
        this.props.onFail?.()
    }

    render() {
        return this.state.failed ? null : this.props.children
    }
}
