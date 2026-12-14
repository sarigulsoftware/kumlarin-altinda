import React from 'react';
import type { ObeliskAnimal, WeightSymbol } from '../../types/puzzles';

interface IconProps {
  size?: number;
  className?: string;
  color?: string;
}

export const SymbolIcon: React.FC<IconProps & { symbol: WeightSymbol }> = ({
  symbol,
  size = 28,
  className = '',
  color = 'currentColor',
}) => {
  switch (symbol) {
    case 'ANKH':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Ankh"
        >
          <ellipse
            cx="16"
            cy="9.5"
            rx="5"
            ry="6.2"
            stroke={color}
            strokeWidth="2.6"
          />
          <line
            x1="16"
            y1="15.8"
            x2="16"
            y2="29"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line
            x1="8.5"
            y1="18.2"
            x2="23.5"
            y2="18.2"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'HORUS_EYE':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Horus Gözü"
        >
          <path
            d="M3 10.5C8.5 7 20 6.8 28.5 10"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M4 15.5C9 10.2 22 10.2 28 15.5C22 20.4 9 20.4 4 15.5Z"
            stroke={color}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="15.5" r="3.1" fill={color} />
          <path
            d="M17 19.5V25.5C17 27.2 15.3 28 13.8 27.2"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M21 19L25.5 24.5C26.5 25.7 25.5 27.5 23.8 26.8"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'SCARAB':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Skarabe"
        >
          <ellipse
            cx="16"
            cy="17"
            rx="6.5"
            ry="8.5"
            stroke={color}
            strokeWidth="2.3"
          />
          <path
            d="M11 12.5H21M16 12.5V25.5"
            stroke={color}
            strokeWidth="2"
          />
          <path
            d="M12.5 8.5C13.5 6.5 18.5 6.5 19.5 8.5"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M9.5 13L5 10M9 17.5L4.5 17.5M10 22L5.5 25M22.5 13L27 10M23 17.5L27.5 17.5M22 22L26.5 25"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'COBRA':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Kobra"
        >
          <path
            d="M17 6C13.5 6 10 8.8 10 12.6C10 16.5 14 17.8 14 21.2C14 23.8 11.2 25.5 8 25.5H24"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 6C20.5 6.5 23 9.5 21.8 13.4C20.8 16.5 17.5 17.6 17.5 21.5V25.5"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="15.5" cy="9.5" r="1.4" fill={color} />
        </svg>
      );

    case 'PYRAMID':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Piramit"
        >
          <polygon
            points="16,5 28,26 4,26"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line
            x1="16"
            y1="5"
            x2="19.5"
            y2="26"
            stroke={color}
            strokeWidth="1.9"
          />
          <line
            x1="9.5"
            y1="17"
            x2="22.8"
            y2="17"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="2 2"
          />
        </svg>
      );

    case 'FEATHER':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-label="Maat Tüyü"
        >
          <path
            d="M9 27L22.5 5.5"
            stroke={color}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M22.5 5.5C26 8.5 25.2 15.5 19.5 21.2C16.2 24.5 13 24.5 11.5 23C10.5 20.5 12.2 14.2 16.8 9.2C18.8 7 20.8 5.8 22.5 5.5Z"
            stroke={color}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M15 17.5L21.5 16.5M17.5 13L23.2 12"
            stroke={color}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export const AnimalReliefIcon: React.FC<IconProps & { animal: ObeliskAnimal }> = ({
  animal,
  size = 34,
  className = '',
  color = 'currentColor',
}) => {
  switch (animal) {
    case 'FALCON':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          className={className}
          aria-label="Şahin"
        >
          <path
            d="M12 29L14.5 18L11 12.5C11 9 14 6.5 18 6.5C21.5 6.5 24 8.5 25.5 10.5L28.5 11.5L25.5 14C24.5 19 22 24 19.5 29H12Z"
            stroke={color}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="10.8" r="1.5" fill={color} />
          <path
            d="M15 17.5L22.5 22M13 29H23"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'JACKAL':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          className={className}
          aria-label="Çakal"
        >
          <path
            d="M11 29V18L13 6L16.5 13L19.5 6.5L21 14L28.5 16.5L27.5 19.5L21.5 20.5L22.5 29H11Z"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="16.8" r="1.4" fill={color} />
        </svg>
      );

    case 'IBIS':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          className={className}
          aria-label="İbis"
        >
          <circle
            cx="15.5"
            cy="10.5"
            r="3.8"
            stroke={color}
            strokeWidth="2.2"
          />
          <path
            d="M19 10.2C24.5 10.5 28.5 13.8 29.5 18.2"
            stroke={color}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M14 14.2C11.5 18 10 22 10.5 26H21.5C21.5 21 19 16.8 16 14.2"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14 26V30M18.5 26V30"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'LION':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          className={className}
          aria-label="Aslan"
        >
          <path
            d="M18 6.5L22.5 8.5L26.5 12.5L27 18.5L24 24.5L18 28.5L12 24.5L9 18.5L9.5 12.5L13.5 8.5L18 6.5Z"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="14.8" cy="15.5" r="1.4" fill={color} />
          <circle cx="21.2" cy="15.5" r="1.4" fill={color} />
          <path
            d="M16 19.5H20L18 21.8L16 19.5ZM18 21.8V24.2"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const TorchFlameIcon: React.FC<{ lit: boolean; size?: number }> = ({
  lit,
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    aria-label={lit ? 'Yanan Meşale' : 'Sönmüş Meşale'}
  >
    {/* Meşale gövdesi */}
    <path
      d="M11.5 15.5H16.5L15.3 25.5H12.7L11.5 15.5Z"
      fill={lit ? '#A67232' : '#4A3D31'}
      stroke={lit ? '#D4A359' : '#6A5848'}
      strokeWidth="1.4"
    />
    <rect
      x="10"
      y="13.8"
      width="8"
      height="2.3"
      rx="1"
      fill={lit ? '#F2B705' : '#5C4D3E'}
    />
    {lit ? (
      <>
        <path
          d="M14 2.5C17.8 6.2 19.2 9.2 17.8 12.2C17 13.7 15.5 14.2 14 14.2C12.5 14.2 11 13.7 10.2 12.2C8.8 9.2 10.2 6.2 14 2.5Z"
          fill="#FF7A00"
        />
        <path
          d="M14 6.2C16 8.5 16.5 10.2 15.7 11.9C15.2 12.8 14.6 13.2 14 13.2C13.4 13.2 12.8 12.8 12.3 11.9C11.5 10.2 12 8.5 14 6.2Z"
          fill="#FFE066"
        />
      </>
    ) : (
      <path
        d="M14 12.5C13.2 10.5 15.2 9 14.2 7"
        stroke="#7D7063"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
    )}
  </svg>
);

export const WalkieMicIcon: React.FC<{ active?: boolean; size?: number }> = ({
  active = false,
  size = 22,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect
      x="9"
      y="3"
      width="6"
      height="11"
      rx="3"
      stroke="currentColor"
      strokeWidth="2"
      fill={active ? 'currentColor' : 'none'}
    />
    <path
      d="M5 11C5 14.866 8.13401 18 12 18C15.866 18 19 14.866 19 11"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <line
      x1="12"
      y1="18"
      x2="12"
      y2="21.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

