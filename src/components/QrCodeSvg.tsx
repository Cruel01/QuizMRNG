import React, { useMemo } from 'react';
import { buildQrSvgPath, generateQrMatrix } from '../quiz/qrCode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 200,
  label = 'QR Code undangan kelas',
  className = '',
}) => {
  const { dimension, pathData } = useMemo(() => {
    const matrix = generateQrMatrix(value);
    return {
      dimension: matrix.length,
      pathData: buildQrSvgPath(matrix),
    };
  }, [value]);

  const quiet = 2;
  const viewSize = dimension + quiet * 2;

  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl bg-white p-3 border border-slate-200 dark:border-transparent shadow-inner ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
      >
        <rect width={viewSize} height={viewSize} fill="#ffffff" />
        <g transform={`translate(${quiet}, ${quiet})`}>
          <path d={pathData} fill="#0f172a" />
        </g>
      </svg>
    </div>
  );
};
