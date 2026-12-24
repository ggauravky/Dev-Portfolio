// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useSyncExternalStore } from 'react'
import { getTheme, subscribeTheme } from '../../lib/theme'
import { ICON } from '../../lib/themeIcon'
import { preloadSky, toggleTheme } from '../../lib/themeWipe'
import './controls.css'

/** A horizon with the light that is in the sky now: the one that leaves the
    button when it is pressed. CSS shows the sun or the moon, so the icon is right
    from the first paint. The label says what a press does. */
export default function ThemeToggle() {
    const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)
    return (
        <button
            type="button"
            className="ds-icon-button ds-theme-toggle"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onPointerEnter={preloadSky}
            onFocus={preloadSky}
            onClick={toggleTheme}
        >
            <svg
                viewBox={`0 0 ${ICON.box} ${ICON.box}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={ICON.stroke}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <clipPath id="theme-horizon"><rect x="-4" y="-8" width="32" height={ICON.cut + 8} /></clipPath>
                <g className="ds-theme-toggle__sun">
                    <g clipPath="url(#theme-horizon)">
                        <circle className="ds-theme-toggle__body" cx={ICON.sun.x} cy={ICON.sun.y} r={ICON.sun.r} />
                    </g>
                    <path className="ds-theme-toggle__spark" d={ICON.rays} />
                </g>
                <g className="ds-theme-toggle__moon">
                    <g clipPath="url(#theme-horizon)">
                        <path className="ds-theme-toggle__body" d={ICON.moon.path} />
                    </g>
                    <path className="ds-theme-toggle__spark" d={ICON.stars} />
                </g>
                <path d={ICON.horizon} />
            </svg>
        </button>
    )
}
