import React from 'react';
import type { Translations } from '../i18n/translations';
import { HankoSealIcon, KyotoCrestDivider } from './Icons';

interface FooterProps {
  t: Translations;
}

export const Footer: React.FC<FooterProps> = ({ t }) => {
  return (
    <footer
      className="no-print border-t py-12 sm:py-14"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-elevated)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <HankoSealIcon className="h-10 w-10 shrink-0" />
          <div
            className="font-serif-display mt-3 text-xl font-semibold tracking-[0.26em]"
            style={{ color: 'var(--text-primary)' }}
          >
            KURO OMAKASE
          </div>
          <div className="mt-1.5">
            <KyotoCrestDivider className="h-3.5 w-24" />
          </div>
          <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {t.footer.address}
          </p>
          <p
            className="font-mono-num mt-1 text-[11px] font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.footer.hours}
          </p>
          <div
            className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t pt-5 text-[11px]"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            <span
              className="font-jp-serif tracking-[0.24em]"
              style={{ color: 'var(--accent-hinoki-deep)' }}
              aria-hidden="true"
            >
              一期一会
            </span>
            <span>·</span>
            <span>{t.footer.craftedBy}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
