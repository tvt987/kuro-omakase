import React from 'react';

interface IconProps {
  className?: string;
}

export const HankoSealIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect
      x="2.5"
      y="2.5"
      width="39"
      height="39"
      rx="2"
      stroke="var(--accent-vermilion)"
      strokeWidth="2.4"
      fill="var(--accent-vermilion-soft)"
    />
    <rect
      x="6"
      y="6"
      width="32"
      height="32"
      rx="1"
      stroke="var(--accent-vermilion)"
      strokeWidth="0.85"
      strokeOpacity="0.65"
    />
    <text
      x="22"
      y="29.5"
      textAnchor="middle"
      fill="var(--accent-vermilion-ink)"
      fontSize="22"
      fontFamily="'Shippori Mincho', 'Noto Serif', Georgia, serif"
      fontWeight="600"
    >
      黒
    </text>
  </svg>
);

export const KyotoCrestDivider: React.FC<IconProps> = ({ className = 'w-28 h-4' }) => (
  <svg viewBox="0 0 120 16" fill="none" className={className} aria-hidden="true">
    <line x1="0" y1="8" x2="46" y2="8" stroke="var(--accent-hinoki)" strokeWidth="0.9" strokeOpacity="0.65" />
    <path d="M60 2.5 L65.5 8 L60 13.5 L54.5 8 Z" stroke="var(--accent-hinoki)" strokeWidth="1" fill="none" />
    <circle cx="60" cy="8" r="1.8" fill="var(--accent-vermilion)" />
    <line x1="74" y1="8" x2="120" y2="8" stroke="var(--accent-hinoki)" strokeWidth="0.9" strokeOpacity="0.65" />
  </svg>
);

export const SunIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" />
    <path strokeLinecap="round" d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.55 1.55M17.52 17.52l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.55-1.55M17.52 6.48l1.55-1.55" />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.2 14.3A8.5 8.5 0 0 1 9.7 3.8a8.5 8.5 0 1 0 10.5 10.5Z" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5 9.8 17.2 19.2 7.5" />
  </svg>
);

export const SparkIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 5.9L20 11l-6.1 2.1L12 19l-1.9-5.9L4 11l6.1-2.1L12 3Z" />
  </svg>
);

export const AlertIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4 21 19.5H3L12 4Z" />
    <path strokeLinecap="round" d="M12 10v4.2M12 17h.01" />
  </svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path strokeLinecap="round" d="M3.5 9.8h17M8 3v3.2M16 3v3.2" />
  </svg>
);

export const PrinterIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 8V4h10v4M6.5 17H5a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-1.5" />
    <rect x="7" y="13.5" width="10" height="6.5" rx="1" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11.5m0 0-4-4m4 4 4-4M4.5 19.5h15" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path strokeLinecap="round" d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
  </svg>
);

export const KnifeCraftIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5 9.2 14.3M9.2 14.3 19.8 3.7c1 1.7.4 4.8-1.9 7.1l-6.4 6.4-2.3-2.9Z" />
  </svg>
);

export const WineSakeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 3h5l-.9 3.6c1.9 1.3 2.9 3.6 2.4 6.4-.5 2.7-1.6 5.4-2.4 7h-3.2c-.8-1.6-1.9-4.3-2.4-7-.5-2.8.5-5.1 2.4-6.4L9.5 3Z" />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m0 0-5.2-5.2M19 12l-5.2 5.2" />
  </svg>
);

export const ShieldLeafIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.2 5 6.2v5.4c0 4.6 3 8.1 7 9.4 4-1.3 7-4.8 7-9.4V6.2l-7-3Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.2 12.2 11.2 14.2 15 10.2" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const CompassMapIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1Z" />
  </svg>
);

export const ThermometerIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0Z" />
    <circle cx="12" cy="17.5" r="1.4" fill="currentColor" />
  </svg>
);

export const TeaLeafIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 19c2-9 7-14 14-14 0 7-5 12-14 14Z" />
    <path strokeLinecap="round" d="M5 19c3.5-3.5 7-6.5 11-9" />
  </svg>
);

export const CounterBuyoutIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <rect x="3" y="6" width="18" height="4" rx="1" />
    <path strokeLinecap="round" d="M6 10v8M18 10v8M9 14h6" />
  </svg>
);

export const FlameSearIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12.3 3.2c.4 2.7-1.1 4.4-2.4 5.9-1.4 1.6-2.4 3.1-2.4 5.2a4.8 4.8 0 0 0 9.6 0c0-2.7-1.6-4.7-2.6-6.2-.4 1.4-1.3 2.1-2.1 2.1.5-2.1 1.4-4.2-.1-7Z"
    />
  </svg>
);

export const CameraTheaterIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <rect x="3" y="6" width="18" height="12" rx="1.5" />
    <path strokeLinecap="round" d="M7 18v2M17 18v2M8 10h8M8 14h5" />
  </svg>
);

export const EyePovIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
    <circle cx="12" cy="12" r="2.7" />
  </svg>
);

export const MacroLensIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="3" />
    <path strokeLinecap="round" d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2" />
  </svg>
);

export const LockSeatIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
    <path strokeLinecap="round" d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" />
    <circle cx="12" cy="15.2" r="1.1" fill="currentColor" />
  </svg>
);

export const VolumeOnIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 9.5H8l4.5-3.8v12.6L8 14.5H4.5v-5Z" />
    <path strokeLinecap="round" d="M16 9a4.5 4.5 0 0 1 0 6M18.6 6.8a7.6 7.6 0 0 1 0 10.4" />
  </svg>
);

export const VolumeOffIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 9.5H8l4.5-3.8v12.6L8 14.5H4.5v-5Z" />
    <path strokeLinecap="round" d="m16 9.5 5 5M21 9.5l-5 5" />
  </svg>
);

export const ResetSparkIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12a7.5 7.5 0 1 0 2.1-5.2L4.5 9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 4.8V9h4.2" />
  </svg>
);
