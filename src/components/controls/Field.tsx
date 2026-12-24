// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Labelled form fields. Each passes its ref and every native attribute on.

import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import './field.css'

type FieldProps = {
    label: string
    hint?: ReactNode
    /** Take both columns of a two-column form. */
    wide?: boolean
}

function Frame({ id, label, hint, wide, children }: FieldProps & { id: string; children: ReactNode }) {
    return (
        <div className={wide ? 'ds-field ds-field--wide' : 'ds-field'}>
            <label htmlFor={id}>{label}</label>
            {children}
            {hint ? <p id={`${id}-hint`} className="ds-field__hint">{hint}</p> : null}
        </div>
    )
}

export const Input = forwardRef<HTMLInputElement, FieldProps & InputHTMLAttributes<HTMLInputElement>>(
    function Input({ id, label, hint, wide, ...rest }, ref) {
        const autoId = useId()
        const fieldId = id ?? autoId
        return (
            <Frame id={fieldId} label={label} hint={hint} wide={wide}>
                <input ref={ref} id={fieldId} aria-describedby={hint ? `${fieldId}-hint` : undefined} {...rest} />
            </Frame>
        )
    },
)

export const Textarea = forwardRef<HTMLTextAreaElement, FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(
    function Textarea({ id, label, hint, wide, rows = 5, ...rest }, ref) {
        const autoId = useId()
        const fieldId = id ?? autoId
        return (
            <Frame id={fieldId} label={label} hint={hint} wide={wide}>
                <textarea ref={ref} id={fieldId} rows={rows} aria-describedby={hint ? `${fieldId}-hint` : undefined} {...rest} />
            </Frame>
        )
    },
)

export const Select = forwardRef<HTMLSelectElement, FieldProps & SelectHTMLAttributes<HTMLSelectElement>>(
    function Select({ id, label, hint, wide, children, ...rest }, ref) {
        const autoId = useId()
        const fieldId = id ?? autoId
        return (
            <Frame id={fieldId} label={label} hint={hint} wide={wide}>
                <span className="ds-field__select">
                    <select ref={ref} id={fieldId} aria-describedby={hint ? `${fieldId}-hint` : undefined} {...rest}>{children}</select>
                    <ChevronDown aria-hidden="true" />
                </span>
            </Frame>
        )
    },
)
