import React, { useMemo } from 'react';
import { buildQrPathData } from '../engines/qrSvg';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  margin?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
  ariaLabel: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 184,
  margin = 2,
  fgColor = '#15120f',
  bgColor = '#ffffff',
  className = '',
  ariaLabel,
}) => {
  const matrix = useMemo(() => buildQrPathData(value, margin), [value, margin]);

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      width={size}
      height={size}
      viewBox={`0 0 ${matrix.size} ${matrix.size}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={matrix.size} height={matrix.size} fill={bgColor} />
      <path d={matrix.pathData} fill={fgColor} />
    </svg>
  );
};
