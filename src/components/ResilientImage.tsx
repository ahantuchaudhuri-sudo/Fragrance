import { useState, type CSSProperties } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  style?: CSSProperties;
}

function EditorialFlaconArtwork({
  title = 'Old Manali Lanes',
  className = '',
  style,
}: {
  title?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#2d3830] via-[#3c463c] to-[#1e2620] ${className}`}
      role="img"
      aria-label={title}
    >
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="manaliBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3c463d" />
            <stop offset="55%" stopColor="#28312a" />
            <stop offset="100%" stopColor="#1b211c" />
          </linearGradient>
          <linearGradient id="manaliGlass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8c6d46" stopOpacity="0.88" />
            <stop offset="22%" stopColor="#b08e5f" stopOpacity="0.95" />
            <stop offset="78%" stopColor="#755838" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#513c26" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="manaliCap" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1c1917" />
            <stop offset="35%" stopColor="#3a332d" />
            <stop offset="100%" stopColor="#14110f" />
          </linearGradient>
          <linearGradient id="manaliStone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4a4843" />
            <stop offset="100%" stopColor="#292724" />
          </linearGradient>
        </defs>

        <rect width="400" height="300" fill="url(#manaliBg)" />
        {/* Soft Himalayan diagonal light beam */}
        <polygon points="0,0 210,0 130,300 0,300" fill="#d6cbb8" fillOpacity="0.06" />
        {/* Subtle distant pine silhouettes */}
        <path
          d="M0 205 L28 168 L52 205 M40 210 L76 156 L108 210 M290 208 L322 162 L352 208 M335 206 L368 172 L400 206"
          stroke="#9aa89b"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          fill="none"
        />

        {/* Pedestal slate stone */}
        <rect x="75" y="232" width="250" height="34" rx="2" fill="url(#manaliStone)" />
        <line x1="75" y1="232" x2="325" y2="232" stroke="#857f73" strokeOpacity="0.45" strokeWidth="1" />

        {/* Bottle shadow */}
        <ellipse cx="200" cy="233" rx="68" ry="6" fill="#0d0f0d" fillOpacity="0.55" />

        {/* Glass bottle neck & cap */}
        <rect x="172" y="54" width="56" height="44" rx="2" fill="url(#manaliCap)" />
        <rect x="180" y="98" width="40" height="10" fill="#292524" />

        {/* Heavy glass flacon body */}
        <rect x="138" y="108" width="124" height="122" rx="4" fill="#d9c6a5" fillOpacity="0.22" stroke="#e5d5bc" strokeOpacity="0.38" strokeWidth="1.5" />
        {/* Amber liquid */}
        <rect x="145" y="118" width="110" height="103" rx="2" fill="url(#manaliGlass)" />
        {/* Glass side highlights */}
        <rect x="146" y="112" width="7" height="114" fill="#fff8ea" fillOpacity="0.2" />
        <rect x="249" y="112" width="4" height="114" fill="#fff8ea" fillOpacity="0.12" />

        {/* Textured cotton label */}
        <rect x="156" y="132" width="88" height="76" rx="1" fill="#f3eee4" />
        <text
          x="200"
          y="164"
          textAnchor="middle"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontSize="22"
          fontWeight="600"
          letterSpacing="3"
          fill="#1c1917"
        >
          GITT
        </text>
        <line x1="176" y1="173" x2="224" y2="173" stroke="#a89e8e" strokeWidth="0.7" />
        <text
          x="200"
          y="188"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="7"
          letterSpacing="0.8"
          fill="#44403c"
        >
          OLD MANALI LANES
        </text>
        <text
          x="200"
          y="198"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="5.5"
          fill="#78716c"
        >
          Eau de Parfum · 50 ml
        </text>
      </svg>
    </div>
  );
}

export default function ResilientImage({
  src,
  alt,
  title,
  className = '',
  loading = 'lazy',
  style,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (src === 'svg://old-manali-lanes' || failed || !src) {
    return <EditorialFlaconArtwork title={title ?? alt} className={className} style={style} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      style={style}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
