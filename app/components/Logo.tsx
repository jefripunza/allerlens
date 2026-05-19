export function LogoIcon({ className = "w-12 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="shieldGrad" x1="50" y1="5" x2="50" y2="95" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3ECA6B" />
          <stop offset="1" stopColor="#1E8A42" />
        </linearGradient>
        <radialGradient id="lensGrad" cx="50" cy="45" r="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0B0C0B" />
          <stop offset="1" stopColor="#1A1A1A" />
        </radialGradient>
      </defs>
      {/* Outer Shield Hexagon/Shape */}
      <path d="M50 5 L85 20 V50 C85 75 50 95 C50 95 15 75 15 50 V20 L50 5 Z" fill="url(#shieldGrad)" />
      
      {/* Inner Lens Area */}
      <circle cx="50" cy="45" r="28" fill="url(#lensGrad)" stroke="#3ECA6B" strokeWidth="3" />
      
      {/* Lens reflection */}
      <path d="M35 30 A 20 20 0 0 1 60 25 A 25 25 0 0 0 30 50 A 20 20 0 0 1 35 30 Z" fill="rgba(255,255,255,0.15)" />
      
      {/* Camera shutter blades simplified */}
      <path d="M 50 17 L 65 30 L 50 45 Z" fill="none" stroke="rgba(62, 202, 107, 0.4)" strokeWidth="1" />
      <path d="M 78 45 L 65 60 L 50 45 Z" fill="none" stroke="rgba(62, 202, 107, 0.4)" strokeWidth="1" />
      <path d="M 50 73 L 35 60 L 50 45 Z" fill="none" stroke="rgba(62, 202, 107, 0.4)" strokeWidth="1" />
      <path d="M 22 45 L 35 30 L 50 45 Z" fill="none" stroke="rgba(62, 202, 107, 0.4)" strokeWidth="1" />

      <circle cx="50" cy="45" r="10" stroke="#3ECA6B" strokeWidth="2" fill="none" />
      <circle cx="50" cy="45" r="3" fill="#3ECA6B" />
      
      {/* AI Sparkles */}
      <path d="M75 75 L80 65 L85 75 L95 80 L85 85 L80 95 L75 85 L65 80 Z" fill="#3ECA6B" />
      <path d="M25 80 L28 73 L31 80 L38 83 L31 86 L28 93 L25 86 L18 83 Z" fill="#FFC53D" />
    </svg>
  );
}
