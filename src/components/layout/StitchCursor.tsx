// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { forwardRef } from 'react'
import './stitched.css'

/** The thread's last stitch, which stands up as a text cursor. createCursor (thread.ts) moves it. */
const StitchCursor = forwardRef<HTMLElement, { className?: string }>(({ className = '' }, ref) => (
    <i ref={ref} className={`st-cursor ${className}`} aria-hidden="true"><b /></i>
))
StitchCursor.displayName = 'StitchCursor'

export default StitchCursor
