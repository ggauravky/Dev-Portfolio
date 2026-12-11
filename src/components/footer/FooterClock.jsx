// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Lucknow wall-clock time (Asia/Kolkata) for the footer (D-175). Its own
// component, so the once-a-minute tick re-renders only this line, never the
// footer. A sun or moon marks day or night there (06:00–17:59 is day).

import { Moon, Sun } from 'lucide-react'
import { timeFormat, useLucknowTime } from '../../lib/liveStatus'

const hourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' })

export default function FooterClock() {
    const now = useLucknowTime()
    const hour = Number(hourFormat.format(now))
    const day = hour >= 6 && hour < 18
    const Icon = day ? Sun : Moon
    return (
        <p className="fclock">
            <Icon className="fclock__icon" size={14} strokeWidth={1.5} aria-hidden="true" />
            <time dateTime={now.toISOString()}>{timeFormat.format(now)}</time>
            <span>
                {' '}in Lucknow, India <span className="fclock__tz">IST</span>
                <span className="sr-only">, {day ? 'daytime' : 'night-time'} there</span>
            </span>
        </p>
    )
}
