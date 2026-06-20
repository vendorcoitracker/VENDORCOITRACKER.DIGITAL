import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE_NAME = 'VendorCOI Tracker'
const SITE_URL = 'https://vendorcoitracker.digital'
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-brand.png`

const upsertMetaTag = (
  selector: string,
  attributeName: string,
  attributeValue: string,
  content: string,
) => {
  let tag = document.head.querySelector<HTMLMetaElement>(selector)

  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attributeName, attributeValue)
    document.head.appendChild(tag)
  }

  tag.content = content
}

const upsertLinkTag = (selector: string, rel: string, href: string) => {
  let tag = document.head.querySelector<HTMLLinkElement>(selector)

  if (!tag) {
    tag = document.createElement('link')
    tag.rel = rel
    document.head.appendChild(tag)
  }

  tag.href = href
}

export const usePageMeta = (title: string, description: string) => {
  const location = useLocation()

  useEffect(() => {
    const fullTitle = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`
    const pathname =
      location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '')
    const canonicalUrl = `${SITE_URL}${pathname}`

    document.title = fullTitle

    upsertMetaTag('meta[name="description"]', 'name', 'description', description)
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle)
    upsertMetaTag(
      'meta[property="og:description"]',
      'property',
      'og:description',
      description,
    )
    upsertMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle)
    upsertMetaTag(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      description,
    )
    upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
    upsertMetaTag('meta[property="og:image"]', 'property', 'og:image', DEFAULT_OG_IMAGE)
    upsertMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', DEFAULT_OG_IMAGE)
    upsertMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', SITE_NAME)
    upsertLinkTag('link[rel="canonical"]', 'canonical', canonicalUrl)
  }, [description, location.pathname, title])
}
