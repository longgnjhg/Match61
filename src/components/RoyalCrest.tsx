/** Arched candy lettering with separate layers for the bevel and the face. */
export function RoyalCrest({ animated }: { animated: boolean }) {
  return (
    <svg
      viewBox="0 0 440 302"
      className={animated ? 'animate-float-slow' : ''}
      role="img"
      aria-label="Royal Crush"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="royalGold" x2="0" y2="1">
          <stop stopColor="#fffce2" />
          <stop offset=".3" stopColor="#fff979" />
          <stop offset=".58" stopColor="#ffcf26" />
          <stop offset="1" stopColor="#ff8d17" />
        </linearGradient>
        <linearGradient id="royalPink" x2="0" y2="1">
          <stop stopColor="#fff1f4" />
          <stop offset=".24" stopColor="#ffb4db" />
          <stop offset=".56" stopColor="#ff559f" />
          <stop offset="1" stopColor="#f51965" />
        </linearGradient>
        <linearGradient id="royalSilk" x2="0" y2="1">
          <stop stopColor="#9959f6" />
          <stop offset=".62" stopColor="#621cc1" />
          <stop offset="1" stopColor="#45148d" />
        </linearGradient>
        <path id="royalArc" d="M20 162 Q220 116 420 162" />
        <path id="crushArc" d="M0 232 Q220 203 440 232" />
        <path id="silkArc" d="M60 257 Q220 287 380 257" />
        <text id="royalLetters" fontFamily="Titan One, sans-serif" fontSize="105" textAnchor="middle">
          <textPath href="#royalArc" startOffset="50%" textLength="350" lengthAdjust="spacingAndGlyphs">ROYAL</textPath>
        </text>
        <text id="crushLetters" fontFamily="Titan One, sans-serif" fontSize="106" textAnchor="middle">
          <textPath href="#crushArc" startOffset="50%" textLength="388" lengthAdjust="spacingAndGlyphs">CRUSH</textPath>
        </text>
        <path id="royalGleam" d="M0-17Q1-1 12 0Q1 1 0 17Q-1 1-12 0Q-1-1 0-17Z" fill="white" />
      </defs>

      {/* Three-point crown with a cut sapphire and ruby finials. */}
      <g transform="translate(220 43)" stroke="#913217" strokeWidth="4">
        <path d="M-64 36L-81-16Q-37 19-29 6L0-31L29 6Q37 19 81-16L64 36Z" fill="url(#royalGold)" />
        <path d="M-70-2L-57 25L-34 20L-48 14ZM70-2L57 25L34 20L48 14Z" fill="#e7720c" stroke="none" />
        <path d="M0-25L-30 18H30Z" fill="#fff09b" stroke="none" />
        <path d="M0-13L16 6L0 25L-16 6Z" fill="#2066da" stroke="#bb5c0a" />
        <path d="M0-13V6H-16ZM16 6H0V25Z" stroke="none" fill="#64efff" />
        {[-1, 1].map(side => (
          <g key={side} transform={`translate(${side * 81} -15)`}>
            <circle r="10" fill="#ff3472" stroke="#ffea68" />
            <circle cx="-3" cy="-3" r="3" fill="white" stroke="none" />
          </g>
        ))}
        <circle cy="-31" r="9" fill="url(#royalGold)" strokeWidth="3" />
      </g>

      <g strokeWidth="25" stroke="#fff9cc" fill="#fff9cc">
        <use href="#royalLetters" y="6" />
        <use href="#crushLetters" y="8" />
      </g>
      {['royalLetters', 'crushLetters'].map((id, index) => (
        <g key={id} fill="#651344">
          <use href={`#${id}`} y="6" stroke="#651344" strokeWidth="18" />
          <use href={`#${id}`} y="1" stroke="#951748" strokeWidth="13" />
          <use href={`#${id}`} y="4" fill={index ? '#cc115d' : '#df5511'} />
          <use href={`#${id}`} y="-2" stroke="#fff9dd" strokeWidth="3"
            fill={index ? 'url(#royalPink)' : 'url(#royalGold)'} />
        </g>
      ))}

      <g stroke="#ffc838" strokeWidth="4">
        <path d="M84 232L18 222L38 246L19 264L84 269ZM356 232L422 222L402 246L421 264L356 269Z" fill="#511277" />
        <path d="M66 227Q220 254 374 227L365 271Q220 302 75 271Z" fill="url(#royalSilk)" />
      </g>
      <text textAnchor="middle" fill="white" fontFamily="Fredoka, sans-serif" fontSize="20" fontWeight="700" letterSpacing="2.6">
        <textPath href="#silkArc" startOffset="50%">CANDY COMBO SAGA</textPath>
      </text>
      <use href="#royalGleam" x="59" y="93" />
      <use href="#royalGleam" x="382" y="169" />
      <use href="#royalGleam" transform="translate(232 49) scale(.63)" />
      <use href="#royalGleam" transform="translate(125 210) scale(.65)" />
    </svg>
  );
}
