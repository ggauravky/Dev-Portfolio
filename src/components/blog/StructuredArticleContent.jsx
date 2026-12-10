import { useEffect, useMemo } from 'react'
import PropTypes from 'prop-types'
import EditorialImage from './EditorialImage'
import Reveal from '../Reveal'

const createSubheadingId = (sectionId, text, index) => {
  const slug = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

  return `${sectionId}-${slug || `detail-${index + 1}`}`
}

// Figures are numbered in reading order (D-168); the expanded view repeats
// the number and caption, so a diagram keeps its context when enlarged.
function ArticleFigure({ image, number }) {
  const label = number ? `Figure ${number}` : ''
  const dialogCaption = [label, image.caption].filter(Boolean).join('. ')
  return (
    <figure className="article-figure">
      {image.scroll ? (
        // Focusable so keyboard users can scroll a diagram wider than the screen.
        <div className="article-figure__scroll" tabIndex={0} role="region" aria-label="Scrollable diagram">
          <EditorialImage image={image} caption={dialogCaption} className="article-diagram" zoomable />
        </div>
      ) : (
        <EditorialImage image={image} caption={dialogCaption} className="article-diagram" zoomable />
      )}
      <figcaption>
        <span>
          {label ? <span className="article-figure__num">{label}</span> : null}
          {image.caption}
        </span>
        <span className="article-image-credit">
          Source: <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{image.credit}</a>
          {image.usageRights === 'unverified' ? ' · Usage rights unverified' : ''}
        </span>
      </figcaption>
    </figure>
  )
}

ArticleFigure.propTypes = {
  image: PropTypes.shape({
    src: PropTypes.string.isRequired,
    alt: PropTypes.string.isRequired,
    caption: PropTypes.string.isRequired,
    credit: PropTypes.string.isRequired,
    sourceUrl: PropTypes.string.isRequired,
    usageRights: PropTypes.string,
    scroll: PropTypes.bool,
  }).isRequired,
  number: PropTypes.number,
}

function StructuredArticleContent({ article, onHeadingsChange }) {
  const imagesById = useMemo(
    () => new Map(article.images.map((image) => [image.id, image])),
    [article.images],
  )

  const figureNumbers = useMemo(() => {
    const numbers = new Map()
    article.sections.forEach((section) => {
      section.blocks.forEach((block) => {
        if (block.type !== 'image' || block.imageId === article.coverImageId) return
        if (imagesById.has(block.imageId) && !numbers.has(block.imageId)) numbers.set(block.imageId, numbers.size + 1)
      })
    })
    return numbers
  }, [article.sections, article.coverImageId, imagesById])

  const subheadingIds = useMemo(() => {
    const ids = new Map()
    article.sections.forEach((section) => {
      section.blocks.forEach((block, index) => {
        if (block.type === 'subheading') ids.set(block, createSubheadingId(section.id, block.text, index))
      })
    })
    return ids
  }, [article.sections])

  useEffect(() => {
    const headings = article.sections.flatMap((section) => [
      { id: section.id, text: section.title, level: 2 },
      ...section.blocks
        .filter((block) => block.type === 'subheading')
        .map((block) => ({ id: subheadingIds.get(block), text: block.text, level: 3 })),
    ])
    onHeadingsChange(headings)
  }, [article.sections, onHeadingsChange, subheadingIds])

  const renderBlock = (block, section, index) => {
    const key = `${section.id}-${block.type}-${index}`

    switch (block.type) {
      case 'paragraph':
        return <p key={key}>{block.text}</p>
      case 'list': {
        const List = block.ordered ? 'ol' : 'ul'
        return <List key={key}>{block.items.map((item, itemIndex) => <li key={`${key}-${itemIndex}`}>{item}</li>)}</List>
      }
      case 'subheading':
        return <h3 key={key} id={subheadingIds.get(block)}>{block.text}</h3>
      case 'metric':
        return (
          // A <dl> may only hold dt/dd groups, so the context line sits beside it.
          <div key={key} className="article-metric">
            <dl><div><dt>{block.label}</dt><dd>{block.value}</dd></div></dl>
            {block.context ? <p>{block.context}</p> : null}
          </div>
        )
      case 'note':
        return (
          <aside key={key} className="article-note" aria-label={block.title || 'Article note'}>
            {block.title ? <strong>{block.title}</strong> : null}
            <p>{block.text}</p>
          </aside>
        )
      case 'table':
        // Wide tables scroll sideways inside their own frame, never the page.
        return (
          <div key={key} className="article-table" role="region" aria-label={block.caption} tabIndex={0}>
            <table>
              <caption>{block.caption}</caption>
              <thead>
                <tr>{block.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={`${key}-${rowIndex}`}>
                    {row.map((cell, cellIndex) => (cellIndex === 0
                      ? <th key={cellIndex} scope="row">{cell}</th>
                      : <td key={cellIndex}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      case 'image': {
        if (block.imageId === article.coverImageId) return null
        const image = imagesById.get(block.imageId)
        return image ? <ArticleFigure key={key} image={image} number={figureNumbers.get(block.imageId)} /> : null
      }
      default:
        return null
    }
  }

  return (
    <div className="article-content article-content-structured">
      {article.sections.map((section) => (
        // The site's one section reveal (D-095). No line mask here: measuring every
        // word of a long article cost ~90 ms of main thread on a throttled phone.
        <Reveal as="section" key={section.id} className="article-section" aria-labelledby={section.id}>
          <h2 id={section.id}>{section.title}</h2>
          {section.blocks.map((block, index) => renderBlock(block, section, index))}
        </Reveal>
      ))}

      <Reveal as="section" className="article-references" aria-labelledby="article-references-title">
        <h2 id="article-references-title">Sources and further reading</h2>
        <ol>
          {article.references.map((reference) => (
            <li key={reference.url}>
              <a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title}</a>
              <span>{reference.publisher}</span>
            </li>
          ))}
        </ol>
      </Reveal>

      {article.disclaimer ? <p className="article-disclaimer">{article.disclaimer}</p> : null}
    </div>
  )
}

StructuredArticleContent.propTypes = {
  article: PropTypes.shape({
    coverImageId: PropTypes.string.isRequired,
    images: PropTypes.arrayOf(PropTypes.object).isRequired,
    sections: PropTypes.arrayOf(PropTypes.object).isRequired,
    references: PropTypes.arrayOf(PropTypes.object).isRequired,
    disclaimer: PropTypes.string,
  }).isRequired,
  onHeadingsChange: PropTypes.func.isRequired,
}

export default StructuredArticleContent
