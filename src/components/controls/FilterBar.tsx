// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import './controls.css'

type FilterBarProps = {
    label: string
    options: { id: string; label: string; count?: number }[]
    value: string
    onChange: (id: string) => void
}

/** Single choice. An option that would show nothing is left out. */
export default function FilterBar({ label, options, value, onChange }: FilterBarProps) {
    return (
        <div className="ds-filter" role="group" aria-label={label}>
            {options.filter((option) => option.count !== 0).map((option) => (
                <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>
                    {option.label}{option.count === undefined ? null : <span>{option.count}</span>}
                </button>
            ))}
        </div>
    )
}
