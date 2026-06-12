import { useEffect, useRef, useState } from "react";
import { pollGamepad } from "../game/gamepadUtil";

interface TitleScreenProps {
  onStart: () => void;
}

const INTRO_LINES = [
  "Один и тот же знак.",
  "В тысяче разных рук.",
  "Тысяча разных значений.",
];

export default function TitleScreen({ onStart }: TitleScreenProps) {
  const [lineIndex, setLineIndex] = useState(-1);
  const [showTitle, setShowTitle] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [inputMode, setInputMode] = useState<"kb" | "gp">("kb");

  const rafRef = useRef(0);
  const showButtonRef = useRef(false);
  const onStartRef = useRef(onStart);
  useEffect(() => { onStartRef.current = onStart; }, [onStart]);
  useEffect(() => { showButtonRef.current = showButton; }, [showButton]);

  useEffect(() => {
    const timings = [600, 1700, 2800, 4200, 5800];
    const timers: ReturnType<typeof setTimeout>[] = [];

    INTRO_LINES.forEach((_, i) => {
      timers.push(setTimeout(() => setLineIndex(i), timings[i]));
    });
    timers.push(setTimeout(() => setShowTitle(true), timings[3]));
    timers.push(setTimeout(() => setShowButton(true), timings[4]));

    return () => timers.forEach(clearTimeout);
  }, []);

  // Gamepad loop: A button = start when button is visible
  useEffect(() => {
    const loop = () => {
      const gp = pollGamepad();
      if (gp.connected) {
        if (gp.justAction && showButtonRef.current) {
          onStartRef.current();
          return;
        }
        if (gp.moveX !== 0 || gp.moveY !== 0 || gp.justAction) {
          setInputMode("gp");
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at 50% 55%, #0e0e1e 0%, #07070f 70%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Courier New', Courier, monospace",
      }}
    >
      {/* Subtle grid */}
      <svg
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.05 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0L0 0 0 40" fill="none" stroke="#4050a0" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)" />
      </svg>

      {/* Animated horizontal rule */}
      <div style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: showTitle ? "min(520px, 80vw)" : "0px",
        height: "1px",
        background: "linear-gradient(90deg, transparent, rgba(100,80,180,0.5), transparent)",
        transition: "width 1.4s ease",
        pointerEvents: "none",
      }} />

      {/* Intro lines */}
      <div style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "18px",
        marginTop: showTitle ? "-160px" : "-60px",
        transition: "margin-top 1.2s ease",
      }}>
        {INTRO_LINES.map((line, i) => (
          <p
            key={i}
            style={{
              color: i === 2 ? "#9090c0" : "#6060a0",
              fontSize: i === 0 ? "1rem" : i === 1 ? "0.9rem" : "0.85rem",
              letterSpacing: "0.22em",
              opacity: lineIndex >= i ? 1 : 0,
              transition: "opacity 1s ease",
              margin: 0,
              textAlign: "center",
            }}
          >
            {line}
          </p>
        ))}
      </div>

      {/* Title block */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "10px",
        opacity: showTitle ? 1 : 0,
        transition: "opacity 1.4s ease",
        marginTop: "20px",
      }}>
        <h1 style={{
          color: "#d0c8e8",
          fontSize: "clamp(1.5rem, 4vw, 2.5rem)",
          fontWeight: 300,
          letterSpacing: "0.4em",
          textTransform: "uppercase",
          margin: 0,
          textShadow: "0 0 40px rgba(140,90,255,0.4)",
        }}>
          The Sacred Symbol
        </h1>

        <p style={{
          color: "#3a3a68",
          fontSize: "0.7rem",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
          margin: 0,
        }}>
          философское исследование
        </p>

        {/* Button */}
        <button
          onClick={onStart}
          style={{
            marginTop: "32px",
            fontFamily: "'Courier New', Courier, monospace",
            background: "transparent",
            border: "1px solid rgba(120,90,200,0.35)",
            color: "#8870c0",
            padding: "11px 44px",
            fontSize: "0.8rem",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            cursor: "pointer",
            opacity: showButton ? 1 : 0,
            transition: "opacity 1s ease, border-color 0.25s, color 0.25s, box-shadow 0.25s",
          }}
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data-input={inputMode}
          onMouseEnter={e => {
            const el = e.currentTarget;
            el.style.borderColor = "rgba(160,110,255,0.8)";
            el.style.color = "#c0a0f0";
            el.style.boxShadow = "0 0 22px rgba(140,90,255,0.25)";
          }}
          onMouseLeave={e => {
            const el = e.currentTarget;
            el.style.borderColor = "rgba(120,90,200,0.35)";
            el.style.color = "#8870c0";
            el.style.boxShadow = "none";
          }}
        >
          {inputMode === "gp" ? "(A)  Войти в архив" : "Войти в архив"}
        </button>
      </div>

      {/* Controls hint at bottom */}
      <div style={{
        position: "absolute",
        bottom: "28px",
        color: "#252545",
        fontSize: "0.65rem",
        letterSpacing: "0.18em",
        opacity: showButton ? 1 : 0,
        transition: "opacity 1s ease 0.4s",
        textAlign: "center",
      }}>
        {inputMode === "gp"
          ? "◎ — движение  ·  (A) — взаимодействие  ·  LB/RB — смена слоя"
          : "WASD / ↑↓←→ — движение  ·  E — взаимодействие  ·  Tab — смена слоя"}
      </div>
    </div>
  );
}
