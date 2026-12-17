import { dedicatedSiteIds, type DedicatedSiteId } from '../dedicated-sites';
import type { MessageKey } from '../i18n/en';
import { siteMarkPaths } from './site-mark-paths';
import { siteCopyKeys } from './sites-copy';

interface SiteMarkProps {
  readonly site: DedicatedSiteId;
  readonly title?: string;
  readonly className?: string;
}

export function SiteMark({ site, title, className }: SiteMarkProps) {
  return (
    <span
      className={className ? `site-mark ${className}` : 'site-mark'}
      data-site={site}
      title={title}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={siteMarkPaths[site]} fill="currentColor" />
      </svg>
    </span>
  );
}

export function SiteSupport({ text }: { readonly text: (key: MessageKey) => string }) {
  return (
    <span className="site-support" role="img" aria-label={text('contextSupportedSitesAria')}>
      <span className="site-support-label">{text('contextSupportedSitesLabel')}</span>
      {dedicatedSiteIds.map((site) => (
        <SiteMark key={site} site={site} title={text(siteCopyKeys[site].contextTitle)} />
      ))}
    </span>
  );
}
