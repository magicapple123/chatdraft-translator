import type { DedicatedSiteId } from '../dedicated-sites';
import { siteMarkPaths } from './site-mark-paths';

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
