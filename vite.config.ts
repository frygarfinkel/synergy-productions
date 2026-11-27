import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { site } from './src/config/site.ts'

/** The public address, used for the share-preview image. Hosts set some of these automatically. */
function siteUrl(): string {
  const env = process.env
  const url =
    env.SITE_URL ||
    site.url ||
    env.URL || // Netlify
    (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    env.CF_PAGES_URL || // Cloudflare Pages
    ''
  return url.replace(/\/+$/, '')
}

/** Writes the title, description and share tags into index.html from the config file. */
function seoTags(): Plugin {
  return {
    name: 'seo-tags',
    transformIndexHtml() {
      const base = siteUrl()
      const { title, description, ogImageAlt } = site.seo
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo: 'head' })
      const tags: HtmlTagDescriptor[] = [
        { tag: 'title', children: title, injectTo: 'head' },
        meta({ name: 'description', content: description }),
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: site.name }),
        meta({ property: 'og:title', content: title }),
        meta({ property: 'og:description', content: description }),
        meta({ property: 'og:image', content: `${base}/og-image.png` }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({ property: 'og:image:alt', content: ogImageAlt }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ProfessionalService',
            name: site.name,
            description,
            telephone: `+${site.whatsappNumber}`,
            ...(base ? { url: base, image: `${base}/og-image.png` } : {}),
          }),
          injectTo: 'head',
        },
      ]
      if (base) {
        tags.push(meta({ property: 'og:url', content: `${base}/` }))
        tags.push({ tag: 'link', attrs: { rel: 'canonical', href: `${base}/` }, injectTo: 'head' })
      }
      return tags
    },
  }
}

export default defineConfig({
  // Hosts that serve from a sub-folder (such as GitHub Pages) set BASE_PATH, e.g. '/my-site/'.
  base: `${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}/`,
  plugins: [react(), tailwindcss(), seoTags()],
})
