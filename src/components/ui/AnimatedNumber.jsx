// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { NUMBER, prefersReducedMotion } from '../../lib/motion'
import { createNumberTween } from '../../lib/numberTween'

/**
 * A count that rolls when it changes (D-168). The first render shows the real
 * value (no count-up on arrival); later changes roll to the new value.
 * Tabular figures, so digits never change width while rolling; the box is
 * never padded, so a count that starts a line stays flush with it.
 * Screen readers get only the final value; the rolling digits are hidden.
 */
export default function AnimatedNumber({ value, className = '' }) {
    const [shown, setShown] = useState(value)
    const tween = useRef(null)

    useEffect(() => {
        tween.current = createNumberTween(setShown, {
            from: value,
            duration: NUMBER.duration,
            instant: prefersReducedMotion(),
        })
        return () => tween.current?.stop()
        // The tween is created once; later values go through `to()` below.
    }, [])

    useEffect(() => {
        tween.current?.to(value)
    }, [value])

    return (
        <span className={`anum ${className}`.trim()}>
            <span aria-hidden="true">{shown}</span>
            <span className="sr-only">{value}</span>
        </span>
    )
}

AnimatedNumber.propTypes = {
    value: PropTypes.number.isRequired,
    className: PropTypes.string,
}
