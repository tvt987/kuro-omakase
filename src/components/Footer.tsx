import React from 'react';
import type { Translations } from '../i18n/translations';
import { HankoSealIcon } from './Icons';

interface FooterProps {
  t: Translations;
}

export const Footer: React.FC<FooterProps> = ({ t }) => {
  return (
    <footer
      className="no-print border-t py-10"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-elevated)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div className="flex items-center gap-3">
          <HankoSealIcon className="h-9 w-9 shrink-0" />
          <div>
            <div
              className="font-serif-display text-base font-semibold tracking-[0.18em]"
              style={{ color: 'var(--text-primary)' }}
            >
              KURO OMAKASE
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.footer.address}
            </div>
          </div>
        </div>

        <div className="space-y-1 md:text-right">
          <div className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
            {t.footer.hours}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {t.footer.craftedBy}
          </div>
        </div>
      </div>
    </footer>
  );
};
