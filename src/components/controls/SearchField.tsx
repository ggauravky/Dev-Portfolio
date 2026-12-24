// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Search } from 'lucide-react'
import './controls.css'

type SearchFieldProps = { label: string; hint: string; value: string; onChange: (value: string) => void }

export default function SearchField({ label, hint, value, onChange }: SearchFieldProps) {
    return (
        <label className="ds-search-field">
            <Search aria-hidden="true" />
            <input
                type="search"
                aria-label={label}
                placeholder={hint}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                autoComplete="off"
                spellCheck={false}
            />
        </label>
    )
}
