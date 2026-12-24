// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// One choice of several, as real radio buttons. Looks like the filter bar.

import { useId } from 'react'
import './field.css'

type ChoiceGroupProps<T extends string | number> = {
    label: string
    options: { value: T; label: string; count?: number }[]
    value: T
    onChange: (value: T) => void
}

export default function ChoiceGroup<T extends string | number>({ label, options, value, onChange }: ChoiceGroupProps<T>) {
    const name = useId()
    return (
        <fieldset className="ds-choice">
            <legend>{label}</legend>
            <div>
                {options.map((option) => (
                    <label key={option.value}>
                        <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
                        <span>{option.label}{option.count === undefined ? null : <small>{option.count}</small>}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    )
}
