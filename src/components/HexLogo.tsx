export default function HexLogo({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ color: 'var(--logo)' }}>
      {/* Left wing */}
      <path
        d="M7.5 7C5 4 1 5.5 2.5 8.5C4 9.5 7.5 8.5 7.5 7Z"
        fill="currentColor" fillOpacity="0.22"
        stroke="currentColor" strokeWidth="0.85" strokeLinejoin="round"
      />
      {/* Right wing */}
      <path
        d="M12.5 7C15 4 19 5.5 17.5 8.5C16 9.5 12.5 8.5 12.5 7Z"
        fill="currentColor" fillOpacity="0.22"
        stroke="currentColor" strokeWidth="0.85" strokeLinejoin="round"
      />
      {/* Body */}
      <ellipse
        cx="10" cy="13" rx="3" ry="4.8"
        fill="currentColor" fillOpacity="0.15"
        stroke="currentColor" strokeWidth="1.1"
      />
      {/* Head */}
      <circle
        cx="10" cy="7.5" r="2.3"
        fill="currentColor" fillOpacity="0.22"
        stroke="currentColor" strokeWidth="1"
      />
      {/* Stripes */}
      <path d="M7.2 12Q10 10.8 12.8 12"
            stroke="currentColor" strokeWidth="1.05" strokeLinecap="round"/>
      <path d="M7.2 14.8Q10 13.6 12.8 14.8"
            stroke="currentColor" strokeWidth="1.05" strokeLinecap="round"/>
      {/* Left antenna */}
      <path d="M9 5.4L7.2 2.8" stroke="currentColor" strokeWidth="0.85" strokeLinecap="round"/>
      <circle cx="6.8" cy="2.3" r="0.9" fill="currentColor"/>
      {/* Right antenna */}
      <path d="M11 5.4L12.8 2.8" stroke="currentColor" strokeWidth="0.85" strokeLinecap="round"/>
      <circle cx="13.2" cy="2.3" r="0.9" fill="currentColor"/>
      {/* Stinger */}
      <path d="M9.2 17.6L10 19.2L10.8 17.6"
            stroke="currentColor" strokeWidth="0.85" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    </svg>
  )
}
