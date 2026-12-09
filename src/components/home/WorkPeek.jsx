// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Tap preview for a "Selected work" row (D-153): the touch-screen stand-in for
// the hover preview. A quiet text button under the row opens the project's
// screenshot and its context line in place; nothing is requested until it is
// opened (the image mounts on open), and the box keeps a fixed 16:10 ratio, so
// the image never shifts the row after it opens. Opening is the visitor's own
// action, so the row growing is expected; only opacity and transform animate.

import { useId, useState } from 'react'
import PropTypes from 'prop-types'
import { projectPreview } from '../../lib/projects'

function WorkPeek({ project }) {
    const [open, setOpen] = useState(false)
    const id = useId()
    const preview = projectPreview(project)
    if (!preview) return null

    return (
        <div className="work-peek" data-open={open ? '' : undefined}>
            <button
                type="button"
                className="work-peek__toggle"
                aria-expanded={open}
                aria-controls={id}
                aria-label={`${open ? 'Hide' : 'Show'} preview of ${project.title}`}
                onClick={() => setOpen((value) => !value)}
            >
                {open ? 'Hide preview' : 'Preview'}
                <span className="work-peek__mark" aria-hidden="true">+</span>
            </button>
            <div id={id} className="work-peek__panel" hidden={!open}>
                {open ? (
                    <figure className="work-peek__figure">
                        <span className="work-peek__frame">
                            <img
                                src={preview.src}
                                alt={`Screenshot of ${project.title}`}
                                width="480"
                                height="300"
                                decoding="async"
                            />
                        </span>
                        <figcaption className="work-peek__meta">{preview.caption.meta}</figcaption>
                    </figure>
                ) : null}
            </div>
        </div>
    )
}

WorkPeek.propTypes = {
    project: PropTypes.shape({
        title: PropTypes.string.isRequired,
    }).isRequired,
}

export default WorkPeek
