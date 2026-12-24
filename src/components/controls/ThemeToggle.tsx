// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'
import { getTheme, subscribeTheme } from '../../lib/theme'
import { toggleTheme } from '../../lib/themeWipe'
import './controls.css'

export default function ThemeToggle() {
    const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)
    const Icon = theme === 'dark' ? Sun : Moon
    return (
        <button
            type="button"
            className="ds-icon-button ds-theme-toggle"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggleTheme}
        >
            <Icon aria-hidden="true" />
            <svg className="ds-theme-toggle__arc" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M3 14A11 11 0 0 1 25 14" stroke="currentColor" strokeDasharray="4 2.7" />
            </svg>
        </button>
    )
}
