import { useEffect, useState } from "react";

interface TitleScreenProps {
  onStart: () => void;
}

export default function TitleScreen({ onStart }: TitleScreenProps) {
  const [visible, setVisible] = useState(false);
  const [showStart, setShowStart] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 300);
    const t2 = setTimeout(() => setShowStart(true), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at center, #0d0d1a 0%, #080810 70%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background grid */}
      <svg
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.06 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#5060a0" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Glowing symbol */}
      <div
        style={{
          fontSize: "80px",
          marginBottom: "40px",
          opacity: visible ? 1 : 0,
          transition: "opacity 1.5s ease",
          filter: "drop-shadow(0 0 24px rgba(160,100,255,0.8)) drop-shadow(0 0 60px rgba(100,60,200,0.4))",
          animation: visible ? "symbolPulse 3s ease-in-out infinite" : "none",
        }}
      >
        ✦
      </div>

      {/* Title */}
      <h1
        style={{
          fontFamily: "'Courier New', Courier, monospace",
          color: "#d0c8e8",
          fontSize: "clamp(1.6rem, 4vw, 2.8rem)",
          letterSpacing: "0.35em",
          textTransform: "uppercase",
          marginBottom: "8px",
          opacity: visible ? 1 : 0,
          transition: "opacity 1.5s ease 0.3s",
          textShadow: "0 0 30px rgba(160,100,255,0.5)",
          fontWeight: 300,
        }}
      >
        The Sacred Symbol
      </h1>

      <p
        style={{
          fontFamily: "'Courier New', Courier, monospace",
          color: "#6060a0",
          fontSize: "0.8rem",
          letterSpacing: "0.2em",
          marginBottom: "60px",
          opacity: visible ? 1 : 0,
          transition: "opacity 1.5s ease 0.6s",
        }}
      >
        интерактивная притча
      </p>

      {/* Start button */}
      <button
        onClick={onStart}
        style={{
          fontFamily: "'Courier New', Courier, monospace",
          background: "transparent",
          border: "1px solid rgba(160,100,255,0.4)",
          color: "#a080d8",
          padding: "12px 40px",
          fontSize: "0.85rem",
          letterSpacing: "0.25em",
          textTransform: "uppercase",
          cursor: "pointer",
          opacity: showStart ? 1 : 0,
          transition: "opacity 1s ease, border-color 0.3s, color 0.3s, box-shadow 0.3s",
          boxShadow: "0 0 0 transparent",
        }}
        onMouseEnter={e => {
          (e.target as HTMLButtonElement).style.borderColor = "rgba(160,100,255,0.9)";
          (e.target as HTMLButtonElement).style.color = "#c8a8f0";
          (e.target as HTMLButtonElement).style.boxShadow = "0 0 20px rgba(160,100,255,0.3)";
        }}
        onMouseLeave={e => {
          (e.target as HTMLButtonElement).style.borderColor = "rgba(160,100,255,0.4)";
          (e.target as HTMLButtonElement).style.color = "#a080d8";
          (e.target as HTMLButtonElement).style.boxShadow = "0 0 0 transparent";
        }}
      >
        Войти
      </button>

      {/* Controls hint */}
      <div
        style={{
          position: "absolute",
          bottom: "30px",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#303060",
          fontSize: "0.7rem",
          letterSpacing: "0.15em",
          opacity: showStart ? 1 : 0,
          transition: "opacity 1s ease 0.5s",
          textAlign: "center",
        }}
      >
        WASD / стрелки — движение &nbsp;·&nbsp; E — взаимодействие
      </div>

      <style>{`
        @keyframes symbolPulse {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 24px rgba(160,100,255,0.8)) drop-shadow(0 0 60px rgba(100,60,200,0.4)); }
          50% { transform: scale(1.08); filter: drop-shadow(0 0 36px rgba(180,120,255,1)) drop-shadow(0 0 80px rgba(120,80,220,0.6)); }
        }
      `}</style>
    </div>
  );
}
