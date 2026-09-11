import React, { useEffect, useState } from 'react';
import { Navigation } from 'lucide-react';

export default function SplashScreen({ onFinish }) {
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setFade(true);
    }, 1400);

    const timer2 = setTimeout(() => {
      onFinish();
    }, 1800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [onFinish]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        background: '#090d16',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fade ? 0 : 1,
        transition: 'opacity 0.4s ease-in-out',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #10b981, #047857)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 0 35px rgba(16, 185, 129, 0.5)',
          marginBottom: '20px',
          animation: 'pulse-icon 1.8s infinite ease-in-out',
        }}
      >
        <Navigation size={40} />
      </div>

      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: '1.6rem',
          letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #ffffff 40%, #a7f3d0)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: '0 0 6px 0',
        }}
      >
        Rider Assistant
      </h1>

      <p style={{ color: 'var(--accent-green)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        Home-to-Home Shift Tracker
      </p>

      {/* Modern Loader Progress */}
      <div
        style={{
          width: '140px',
          height: '4px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '4px',
          marginTop: '30px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '60%',
            background: 'var(--accent-green)',
            borderRadius: '4px',
            animation: 'splash-bar 1.5s ease-in-out infinite',
          }}
        />
      </div>

      <style>{`
        @keyframes splash-bar {
          0% { left: -60%; width: 40%; }
          50% { left: 30%; width: 70%; }
          100% { left: 100%; width: 40%; }
        }
      `}</style>
    </div>
  );
}
