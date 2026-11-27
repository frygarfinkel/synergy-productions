interface Props {
  image: { src: string; alt: string; small?: string }
  /** Height divided by width, used to ask Unsplash for the right crop. */
  ratio?: number
  sizes?: string
  className?: string
}

const WIDTHS = [480, 800, 1200, 1800]

/** Adds the site's base folder to local files such as '/photos/x.jpg'. */
const local = (path: string) => (path.startsWith('/') ? import.meta.env.BASE_URL + path.slice(1) : path)

export default function Photo({ image, ratio = 0.5, sizes = '100vw', className = '' }: Props) {
  const unsplash = image.src.startsWith('https://images.unsplash.com/')
  const url = (w: number) => `${image.src}?auto=format&fit=crop&q=50&w=${w}&h=${Math.round(w * ratio)}`
  return (
    <img
      src={unsplash ? url(1200) : local(image.src)}
      srcSet={
        unsplash
          ? WIDTHS.map((w) => `${url(w)} ${w}w`).join(', ')
          : image.small && `${local(image.small)} 640w, ${local(image.src)} 1030w`
      }
      sizes={unsplash || image.small ? sizes : undefined}
      width={1200}
      height={Math.round(1200 * ratio)}
      alt={image.alt}
      loading="lazy"
      decoding="async"
      className={`object-cover ${className}`}
    />
  )
}
