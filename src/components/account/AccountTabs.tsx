// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
import { useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

type AccountTabsProps = {
    /** Starts the ids that tie a tab to its panel. */
    id: string
    tabs: { key: string; label: string }[]
    value: string
    onChange: (key: string) => void
    children: ReactNode
}

/** My Activity's sections, one at a time. Arrow keys, Home and End move between them. */
export default function AccountTabs({ id, tabs, value, onChange, children }: AccountTabsProps) {
    const list = useRef<HTMLDivElement>(null)

    const move = (event: KeyboardEvent) => {
        const at = tabs.findIndex(({ key }) => key === value)
        const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[event.key]
        if (next === undefined) return
        event.preventDefault()
        const index = (next + tabs.length) % tabs.length
        onChange(tabs[index].key)
        ;(list.current?.children[index] as HTMLElement | undefined)?.focus()
    }

    return (
        <>
            <div className="ds-inset ac-tabs">
                <div ref={list} role="tablist" aria-label="Account sections" onKeyDown={move}>
                    {tabs.map(({ key, label }) => (
                        <button
                            key={key}
                            id={`${id}-tab-${key}`}
                            type="button"
                            role="tab"
                            aria-selected={value === key}
                            aria-controls={`${id}-panel`}
                            tabIndex={value === key ? 0 : -1}
                            onClick={() => onChange(key)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <div key={value} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`} className="ac-panel">
                {children}
            </div>
        </>
    )
}
