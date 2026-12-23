/**
 * Lightweight, zero-overhead Aurora Opal backdrop using pure CSS layered
 * radial gradients. Eliminates multi-pass GPU blur filters, infinite layer
 * animations, and SVG turbulence filters that caused frame drops and black
 * screen compositor resets.
 */
export default function BackgroundAnimation() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none select-none"
      style={{
        backgroundColor: '#EBF0F7',
        backgroundImage: [
          'radial-gradient(62% 52% at 10% 8%, rgba(14, 138, 148, 0.20) 0%, rgba(56, 178, 184, 0.08) 45%, transparent 72%)',
          'radial-gradient(56% 48% at 92% 14%, rgba(218, 148, 102, 0.20) 0%, rgba(238, 198, 162, 0.08) 48%, transparent 74%)',
          'radial-gradient(52% 48% at 48% 52%, rgba(168, 114, 164, 0.14) 0%, rgba(206, 174, 212, 0.06) 50%, transparent 75%)',
          'radial-gradient(60% 54% at 88% 92%, rgba(28, 62, 128, 0.16) 0%, rgba(18, 102, 118, 0.07) 48%, transparent 74%)',
          'radial-gradient(54% 48% at 12% 88%, rgba(72, 142, 206, 0.15) 0%, rgba(174, 218, 240, 0.07) 52%, transparent 76%)',
          'linear-gradient(155deg, #EEF3FA 0%, #E4EFF5 32%, #F3ECF6 64%, #E6F2F4 100%)',
        ].join(', '),
      }}
    >
      {/* Subtle architectural lattice */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15, 34, 58, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(14, 124, 134, 0.035) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
    </div>
  );
}
