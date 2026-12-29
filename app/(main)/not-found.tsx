import NotFoundPanel from './components/NotFoundPanel'

/**
 * 404 for `notFound()` thrown inside the (main) route group (docs, models,
 * changelog…). The (main) layout wraps it in SiteChrome, so the pill header
 * and footer are already there; this only adds the panel in the content area.
 */
export default function MainNotFound() {
  return <NotFoundPanel />
}
