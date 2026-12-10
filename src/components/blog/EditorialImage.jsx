import { useCallback, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Maximize2, X } from 'lucide-react'

/**
 * An article image. Zoomable ones open in a modal <dialog>.
 * D-168: a non-priority image fades in once decoded, over the frame's own
 * surface (the priority cover is the LCP candidate and never fades). The
 * expanded view repeats the figure's caption, which arrives a beat behind
 * the image; its close control says "Close" with the Esc key on pointer
 * devices and is an X on touch.
 */
function EditorialImage({ image, caption = '', className = '', priority = false, zoomable = false }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(priority)
  const dialogRef = useRef(null)

  // A cached image can finish before React attaches onLoad: read it on mount.
  const imgRef = useCallback((node) => {
    if (node?.complete && node.naturalWidth > 0) setLoaded(true)
  }, [])

  const imageElement = failed ? (
    <div className={`editorial-image-fallback ${className}`} role="img" aria-label={`Image unavailable: ${image.alt}`}>
      <span>Diagram unavailable</span>
      <small>{image.src}</small>
    </div>
  ) : (
    <img
      ref={imgRef}
      src={image.src}
      alt={image.alt}
      className={className}
      data-loaded={loaded ? undefined : 'false'}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
    />
  )

  if (!zoomable || failed) return imageElement

  const openDialog = () => dialogRef.current?.showModal()
  const closeDialog = () => dialogRef.current?.close()

  return (
    <>
      <button type="button" className="editorial-image-trigger" onClick={openDialog} aria-label={`Expand diagram: ${image.alt}`}>
        {imageElement}
        <span aria-hidden="true"><Maximize2 size={16} strokeWidth={1.5} /> Expand</span>
      </button>
      <dialog ref={dialogRef} className="editorial-image-dialog" onClick={(event) => {
        if (event.target === dialogRef.current) closeDialog()
      }}>
        <button type="button" className="editorial-image-close" onClick={closeDialog} aria-label="Close expanded diagram">
          <span className="editorial-image-close__label" aria-hidden="true">Close <kbd className="editorial-image-close__kbd">Esc</kbd></span>
          <X className="editorial-image-close__icon" size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <figure className="editorial-image-dialog__figure">
          <img src={image.src} alt={image.alt} />
          {caption ? <figcaption className="editorial-image-dialog__caption">{caption}</figcaption> : null}
        </figure>
      </dialog>
    </>
  )
}

EditorialImage.propTypes = {
  image: PropTypes.shape({
    src: PropTypes.string.isRequired,
    alt: PropTypes.string.isRequired,
  }).isRequired,
  caption: PropTypes.string,
  className: PropTypes.string,
  priority: PropTypes.bool,
  zoomable: PropTypes.bool,
}

export default EditorialImage
