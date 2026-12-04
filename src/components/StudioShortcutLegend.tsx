import React from 'react';

export interface StudioShortcutItem {
  keys: string;
  labelEn: string;
  labelVi: string;
}

interface StudioShortcutLegendProps {
  lang: 'en' | 'vi';
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  items: readonly StudioShortcutItem[];
}

export const StudioShortcutLegend: React.FC<StudioShortcutLegendProps> = ({
  lang,
  open,
  onToggle,
  onClose,
  items,
}) => {
  const isVi = lang === 'vi';

  return (
    <div className="no-print fixed bottom-3 left-3 z-40 flex max-w-[calc(100vw-24px)] flex-col items-start gap-2">
      {open && (
        <div
          role="dialog"
          aria-label={isVi ? 'Phím tắt điều khiển Studio' : 'Studio Keyboard Shortcuts'}
          data-testid="studio-shortcut-dialog"
          className="gallery-frame w-[280px] max-w-[calc(100vw-24px)] p-3.5 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-glass)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="mb-2 flex items-center justify-between gap-2 border-b pb-1.5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span
              className="font-mono-num text-[10px] font-bold tracking-[0.14em] uppercase"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {isVi ? 'PHÍM TẮT KURO STUDIO' : 'KURO STUDIO SHORTCUTS'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng bảng phím tắt' : 'Close shortcuts'}
              className="font-mono-num cursor-pointer border px-1.5 py-0.5 text-[9.5px] font-semibold transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-muted)',
              }}
            >
              ESC
            </button>
          </div>

          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {items.map((item) => (
              <li
                key={item.keys}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span style={{ color: 'var(--text-secondary)' }}>
                  {isVi ? item.labelVi : item.labelEn}
                </span>
                <kbd
                  className="font-mono-num shrink-0 border px-1.5 py-0.5 text-[10px] font-semibold"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {item.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={isVi ? 'Mở bảng phím tắt Studio (?)' : 'Toggle Studio Shortcuts (?)'}
        data-testid="studio-shortcut-pill"
        className="font-mono-num inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase shadow-md backdrop-blur-md transition-all"
        style={{
          backgroundColor: 'var(--bg-glass)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <kbd
          className="px-1.5 py-0.5 text-[10px] font-bold"
          style={{
            backgroundColor: 'var(--accent-vermilion)',
            color: 'var(--text-on-vermilion)',
          }}
        >
          ?
        </kbd>
        <span className="hidden sm:inline">
          {isVi ? 'PHÍM TẮT' : 'SHORTCUTS'}
        </span>
      </button>
    </div>
  );
};
