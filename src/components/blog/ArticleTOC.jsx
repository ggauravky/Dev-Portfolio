import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'

function ArticleTOC({ headings }) {
  const [activeId, setActiveId] = useState(headings[0]?.id || '')
  const navRef = useRef(null)
  const markRef = useRef(null)

  // D-148: one accent tick travels to the current section instead of each
  // link drawing its own. Measured on activation only (layout offsets); the
  // first placement snaps, later ones glide (transform only).
  useLayoutEffect(() => {
    const place = () => {
      const nav = navRef.current
      const mark = markRef.current
      if (!nav || !mark) return
      const link = nav.querySelector('a.is-active')
      if (!link || link.offsetParent === null) {
        mark.removeAttribute('data-on')
        return
      }
      const y = link.offsetTop + link.offsetHeight / 2
      mark.style.transform = `translate3d(0, ${y}px, 0)`
      if (!mark.hasAttribute('data-on')) {
        mark.setAttribute('data-on', '')
        requestAnimationFrame(() => mark.setAttribute('data-glide', ''))
      }
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [activeId, headings])

  useEffect(() => {
    setActiveId(headings[0]?.id || '')
    if (headings.length < 3 || !('IntersectionObserver' in window)) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting)
        if (visible?.target?.id) setActiveId(visible.target.id)
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0 },
    )

    headings.forEach(({ id }) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })

    return () => observer.disconnect()
  }, [headings])

  if (headings.length < 3) return null

  return (
    <aside className="article-toc" aria-label="Table of contents">
      <p>On this page</p>
      <nav ref={navRef}>
        <span ref={markRef} className="article-toc__mark" aria-hidden="true" />
        {headings.map((heading) => (
          <a
            key={heading.id}
            href={`#${heading.id}`}
            className={activeId === heading.id ? 'is-active' : ''}
            data-level={heading.level}
          >
            {heading.text}
          </a>
        ))}
      </nav>
    </aside>
  )
}

ArticleTOC.propTypes = {
  headings: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    level: PropTypes.number.isRequired,
  })).isRequired,
}

export default ArticleTOC
