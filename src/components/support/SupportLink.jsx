// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// "Support my work" (D-149): a quiet text link to /support, never a donate
// button. A small lime heart, the label, and the travelling arrow (D-148); an
// optional mono note underneath (the Home hero). On hover / focus the heart
// grows a touch and lightens (CSS transitions, the same path back on
// hover-out); nothing loops. The Home shell in index.html carries the same
// markup, so keep the two in step.

import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { Heart } from 'lucide-react'
import RowArrow from '../ui/RowArrow'
import '../ui/ui.css'

function SupportLink({ note, className = '' }) {
    return (
        <Link
            to="/support"
            className={`support-link${note ? ' support-link--note' : ''} ${className}`.trim()}
        >
            <span className="support-link__line">
                <Heart className="support-link__heart" size={14} strokeWidth={1.5} aria-hidden="true" />
                <span className="support-link__label">Support my work</span>
                <RowArrow className="support-link__arrow" />
            </span>
            {note ? <span className="support-link__note">{note}</span> : null}
        </Link>
    )
}

SupportLink.propTypes = {
    note: PropTypes.string,
    className: PropTypes.string,
}

export default SupportLink
