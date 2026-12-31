import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import MainLayout from '../layouts/MainLayout';
import PageRenderer from '../components/cms/PageRenderer';
import BlogLoadError from '../components/blog/BlogLoadError';
import AdSlot from '../components/monetization/AdSlot';
import { getBlogPostBySlug, localizeReadingTime, resolveContentSeo } from '../services/contentOperations';
import { resolveAsset } from '../services/assetRegistry';
import { recordPostView } from '../services/engagement';
import ShareButtons from '../components/blog/ShareButtons';
import PostFeedback from '../components/blog/PostFeedback';
import { useAuth } from '../admin/context/AuthContext';
import { getLocaleFromPathname } from '../i18n';

const SITE_URL = 'https://naiimbsili.com';
const SEO_LOCALES = ['en', 'fr', 'ar'];

function localizedArticlePath(basePath, locale) {
  const cleanPath = basePath.replace(/^\/(?:fr|ar)(?=\/)/, '') || '/';
  return locale === 'en' ? cleanPath : `/${locale}${cleanPath}`;
}

export default function BlogPostPage() {
  const { t, i18n } = useTranslation();
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { isEditor, loading: authLoading } = useAuth();
  const isPreviewRequested = searchParams.get('preview') === 'true';
  const isAuthorizedPreview = !authLoading && Boolean(isEditor) && isPreviewRequested;
  const routeLocale = getLocaleFromPathname(typeof window !== 'undefined' ? window.location.pathname : '');
  const currentLocale = routeLocale || i18n.language?.slice(0, 2) || 'en';
  const dateLocale = currentLocale === 'fr' ? 'fr-FR' : currentLocale === 'ar' ? 'ar' : 'en-US';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const direction = currentLocale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLocale;
    document.documentElement.dir = direction;
    document.body?.setAttribute('dir', direction);
  }, [currentLocale]);

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [views, setViews] = useState(null);

  useEffect(() => {
    // If preview is requested, wait until auth state is resolved so editor privileges are known
    if (isPreviewRequested && authLoading) {
      return;
    }

    let isMounted = true;

    async function loadPost() {
      setLoading(true);
      setNotFound(false);
      setLoadFailed(false);
      const res = await getBlogPostBySlug(slug, {
        isPreview: isPreviewRequested,
        isEditor: Boolean(isEditor),
      });

      if (!isMounted) return;

      const foundPost = res?.data || res;
      if (foundPost && (foundPost.id || foundPost.title || foundPost.slug)) {
        setPost(foundPost);
      } else if (res?.error) {
        setLoadFailed(true);
      } else {
        setNotFound(true);
      }
      setLoading(false);
    }

    loadPost();

    return () => {
      isMounted = false;
    };
  }, [slug, isPreviewRequested, isEditor, authLoading, attempt]);

  // Count a view once the published article is loaded (skipped in preview mode).
  useEffect(() => {
    if (isAuthorizedPreview || !post || notFound || loadFailed) return undefined;
    let mounted = true;
    (async () => {
      const res = await recordPostView(slug);
      if (mounted && typeof res.data === 'number') setViews(res.data);
    })();
    return () => { mounted = false; };
  }, [post, isAuthorizedPreview, notFound, loadFailed, slug]);

  if (loading) {
    return (
      <MainLayout>
        <div className="min-vh-50 d-flex align-items-center justify-content-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">{t('blog.loading')}</span>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (loadFailed) {
    return (
      <MainLayout>
        <Helmet>
          <title>{t('blog.loadErrorTitle')} — Naïm Bsili</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <div className="container pt-5 mt-5">
          <BlogLoadError onRetry={() => setAttempt((n) => n + 1)} />
        </div>
      </MainLayout>
    );
  }

  if (notFound || !post) {
    return (
      <MainLayout>
        <Helmet>
          <title>{t('blog.notFoundTitle')} — Naïm Bsili</title>
        </Helmet>
        <div className="container d-flex flex-column align-items-center justify-content-center text-center py-5">
          <i className="bi bi-file-earmark-x display-3 text-muted mb-3"></i>
          <h2 className="fw-bold mb-2">{t('blog.notFoundTitle')}</h2>
          <p className="text-secondary mb-4" style={{ maxWidth: '420px' }}>
            {t('blog.notFoundBody', { slug })}
          </p>
          <Link to="/blog" className="btn btn-primary-custom rounded-pill px-4">
            <i className="bi bi-arrow-left me-1"></i> {t('blog.backToCatalog')}
          </Link>
        </div>
      </MainLayout>
    );
  }

  const meta = post.metadata || {};
  const seo = resolveContentSeo(post, {}, currentLocale);
  // Only announce translations that exist; a missing one shows the English text.
  const articleLocales = SEO_LOCALES.filter((locale) => locale === 'en' || meta.i18n?.[locale]);
  const cover = meta.featuredImage ? resolveAsset(meta.featuredImage) : null;
  const relationships = Array.isArray(meta.relationships) ? meta.relationships : [];

  // Phase 3 — localized article content (falls back to default English).
  const tx = (currentLocale !== 'en' && meta.i18n) ? meta.i18n[currentLocale] : null;
  const displayTitle = (tx && tx.title) || post.title;
  const displayExcerpt = (tx && tx.excerpt) || meta.excerpt;
  const sections = (tx && Array.isArray(tx.sections) && tx.sections.length)
    ? tx.sections
    : (Array.isArray(meta.sections) ? meta.sections : []);

  const dateStr = meta.publishedAt
    ? new Date(meta.publishedAt).toLocaleDateString(dateLocale, { month: 'long', day: 'numeric', year: 'numeric' })
    : t('blog.draftPreview');

  return (
    <MainLayout>
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="robots" content={seo.robots} />
        <link rel="canonical" href={`${SITE_URL}${seo.canonical}`} />
        {articleLocales.map((alternateLocale) => (
          <link
            key={alternateLocale}
            rel="alternate"
            hrefLang={alternateLocale}
            href={`${SITE_URL}${localizedArticlePath(seo.baseCanonical, alternateLocale)}`}
          />
        ))}
        <link
          rel="alternate"
          hrefLang="x-default"
          href={`${SITE_URL}${localizedArticlePath(seo.baseCanonical, 'en')}`}
        />
        <meta property="og:site_name" content="Naïm Bsili" />
        <meta property="og:title" content={seo.ogTitle} />
        <meta property="og:description" content={seo.ogDescription} />
        <meta property="og:url" content={`${SITE_URL}${seo.canonical}`} />
        <meta property="og:locale" content={currentLocale === 'fr' ? 'fr_FR' : currentLocale === 'ar' ? 'ar_AR' : 'en_US'} />
        {articleLocales.filter((alternateLocale) => alternateLocale !== currentLocale).map((alternateLocale) => (
          <meta
            key={alternateLocale}
            property="og:locale:alternate"
            content={alternateLocale === 'fr' ? 'fr_FR' : alternateLocale === 'ar' ? 'ar_AR' : 'en_US'}
          />
        ))}
        {seo.ogImage && <meta property="og:image" content={seo.ogImage} />}
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seo.ogTitle} />
        <meta name="twitter:description" content={seo.ogDescription} />
        {seo.ogImage && <meta name="twitter:image" content={seo.ogImage} />}
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: displayTitle,
            description: seo.description,
            inLanguage: currentLocale,
            url: `${SITE_URL}${seo.canonical}`,
            image: seo.ogImage ? [seo.ogImage] : undefined,
            author: { '@type': 'Person', name: meta.author || 'Naïm Bsili' },
            datePublished: meta.publishedAt || undefined,
            dateModified: post.updated_at || undefined,
          })}
        </script>
      </Helmet>

      {/* Preview Notification Banner */}
      {isAuthorizedPreview && (
        <div className="bg-warning bg-opacity-25 border-bottom border-warning py-2 text-center text-dark small fw-semibold">
          <i className="bi bi-eye-fill me-1"></i> {t('blog.previewBanner', { title: post.title, status: post.status })}
        </div>
      )}

      <div className="flex-grow-1 pt-4 pb-5">
        <article className="container">
          {/* Breadcrumb & Meta Bar */}
          <div className="max-w-4xl mx-auto pt-3 mb-4">
            <div className="d-flex align-items-center gap-2 small text-muted mb-3">
              <Link to="/blog" className="text-secondary text-decoration-none hover-text-primary">
                Blog
              </Link>
              <i className="bi bi-chevron-right" style={{ fontSize: '0.65rem' }}></i>
              <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2">
                {meta.category || t('blog.categoryFallback')}
              </span>
              <span className="ms-auto text-muted d-inline-flex align-items-center gap-2" style={{ fontSize: '0.75rem' }}>
                {views !== null && (
                  <span><i className="bi bi-eye me-1"></i>{t('blog.views', { count: views })}</span>
                )}
                <span><i className="bi bi-clock me-1"></i>{localizeReadingTime(meta.readingTime, t) || t('blog.readingFallback')}</span>
              </span>
            </div>

            {/* Article Headline */}
            <h1 className="display-4 fw-bold font-heading mb-3 text-dark">
              {displayTitle}
            </h1>

            {/* Excerpt Lead */}
            {displayExcerpt && (
              <p className="lead text-secondary mb-4">
                {displayExcerpt}
              </p>
            )}

            {/* Author & Published Info */}
            <div className="d-flex align-items-center gap-3 pb-4 border-bottom">
              <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '42px', height: '42px', fontSize: '1rem' }}>
                NB
              </div>
              <div>
                <div className="fw-semibold text-dark small">{meta.author || 'Naïm Bsili'}</div>
                <div className="text-muted small" style={{ fontSize: '0.75rem' }}>
                  {dateStr}{meta.wordCount ? ` · ${t('blog.words', { count: meta.wordCount })}` : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Featured Hero Cover Image */}
          {cover && (
            <div className="max-w-4xl mx-auto mb-5 rounded-4 overflow-hidden shadow-sm">
              <img src={cover} alt={displayTitle} className="w-100 object-fit-cover" style={{ maxHeight: '460px' }} />
            </div>
          )}

          {/* Article Structured Body via PageRenderer */}
          <div className="max-w-4xl mx-auto">
            <AdSlot placement="article_top" />
            {sections.length > 0 ? (
              <PageRenderer
                page={{ title: displayTitle, template: 'default' }}
                sections={sections}
                loading={false}
              />
            ) : (
              <div className="cms-prose py-4 text-secondary">
                <p>{meta.content || meta.body || t('blog.noContent')}</p>
              </div>
            )}
            <AdSlot placement="article_bottom" />
          </div>

          {/* Share */}
          <div className="max-w-4xl mx-auto pt-4 mt-4 border-top">
            <ShareButtons title={displayTitle} />
          </div>

          {/* Tags */}
          {Array.isArray(meta.tags) && meta.tags.length > 0 && (
            <div className="max-w-4xl mx-auto pt-4 border-top mt-5">
              <span className="small fw-semibold text-uppercase text-muted me-2" style={{ fontSize: '0.7rem' }}>
                {t('blog.tags')}
              </span>
              <div className="d-inline-flex flex-wrap gap-1">
                {meta.tags.map((tag) => (
                  <span key={tag} className="badge bg-light text-secondary border rounded-pill px-2 py-1" style={{ fontSize: '0.75rem' }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Related Content / Case Studies */}
          {relationships.length > 0 && (
            <div className="max-w-4xl mx-auto mt-5 pt-4 border-top">
              <h4 className="fw-bold mb-3 font-heading">{t('blog.related')}</h4>
              <div className="row g-3">
                {relationships.map((rel) => (
                  <div key={rel.id} className="col-12 col-md-6">
                    <div className="card h-100 rounded-3 p-3 border border-light-subtle bg-white shadow-xs">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill" style={{ fontSize: '0.65rem' }}>
                          {rel.type}
                        </span>
                      </div>
                      <h6 className="fw-bold mb-2">
                        <Link to={rel.public_route || `/work/${rel.slug}`} className="text-dark text-decoration-none hover-text-primary">
                          {rel.title}
                        </Link>
                      </h6>
                      <Link to={rel.public_route || `/work/${rel.slug}`} className="small text-primary fw-semibold text-decoration-none mt-auto">
                        {t('blog.explore', { type: rel.type })} <i className="bi bi-arrow-right ms-1"></i>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reader feedback (ratings) */}
          {!isAuthorizedPreview && (
            <div className="max-w-4xl mx-auto mt-5 pt-4 border-top">
              <PostFeedback slug={slug} />
            </div>
          )}

          {/* Back to Blog CTA */}
          <div className="max-w-4xl mx-auto text-center mt-5 pt-4">
            <Link to="/blog" className="btn btn-outline-dark rounded-pill px-4">
              <i className="bi bi-arrow-left me-1"></i> {t('blog.viewAll')}
            </Link>
          </div>
        </article>
      </div>
    </MainLayout>
  );
}
