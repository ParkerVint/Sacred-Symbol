import { useCallback, useEffect, useRef, useState } from "react";
import { pollGamepad } from "../game/gamepadUtil";

interface TitleScreenProps {
  onStart: () => void;
}

const INTRO_LINES = [
  "Один и тот же знак.",
  "В тысяче разных рук.",
  "Тысяча разных значений.",
];

const TIMINGS = [600, 1700, 2800, 4200, 5800];

export default function TitleScreen({ onStart }: TitleScreenProps) {
  const [lineIndex, setLineIndex] = useState(-1);
  const [showTitle, setShowTitle] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [inputMode, setInputMode] = useState<"kb" | "gp">("kb");

  const rafRef = useRef(0);
  const showButtonRef = useRef(false);
  const onStartRef = useRef(onStart);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => { onStartRef.current = onStart; }, [onStart]);
  useEffect(() => { showButtonRef.current = showButton; }, [showButton]);

  // Skip intro and immediately reveal button
  const skipToButton = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setLineIndex(INTRO_LINES.length - 1);
    setShowTitle(true);
    setShowButton(true);
  }, []);

  // Timed intro sequence
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    INTRO_LINES.forEach((_, i) => {
      timers.push(setTimeout(() => setLineIndex(i), TIMINGS[i]));
    });
    timers.push(setTimeout(() => setShowTitle(true), TIMINGS[3]));
    timers.push(setTimeout(() => setShowButton(true), TIMINGS[4]));
    timersRef.current = timers;
    return () => timers.forEach(clearTimeout);
  }, []);

  // Keyboard: any key skips intro; Enter/Space starts when button is ready
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Ignore modifier-only presses
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;

      setInputMode("kb");

      if (showButtonRef.current) {
        onStartRef.current();
      } else {
        skipToButton();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [skipToButton]);

  // Click anywhere on the screen (but not the button itself — button handles its own click)
  const handleScreenClick = useCallback(() => {
    setInputMode("kb");
    if (showButtonRef.current) {
      onStartRef.current();
    } else {
      skipToButton();
    }
  }, [skipToButton]);

  // Gamepad RAF loop
  useEffect(() => {
    const loop = () => {
      const gp = pollGamepad();
      if (gp.connected) {
        if (gp.moveX !== 0 || gp.moveY !== 0 || gp.justAction || gp.justLayerPrev || gp.justLayerNext) {
          setInputMode("gp");
        }
        if (gp.justAction) {
          if (showButtonRef.current) {
            onStartRef.current();
            return;
          } else {
            skipToButton();
          }
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [skipToButton]);

  return (
    <div
      onClick={handleScreenClick}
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
        cursor: "default",
      }}
    >
      {/* Subtle grid */}
      <svg
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.05, pointerEvents: "none" }}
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
        pointerEvents: "none",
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
        pointerEvents: "none",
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
      </div>

      {/* Start button */}
      <button
        onClick={e => { e.stopPropagation(); onStart(); }}
        style={{
          marginTop: "52px",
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
          pointerEvents: showButton ? "auto" : "none",
          transition: "opacity 1s ease, border-color 0.25s, color 0.25s, box-shadow 0.25s",
        }}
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
        {inputMode === "gp" ? "(A) · Войти в архив" : "Войти в архив"}
      </button>

      {/* Skip hint — shown while intro plays */}
      <div style={{
        position: "absolute",
        bottom: "28px",
        color: "#252545",
        fontSize: "0.65rem",
        letterSpacing: "0.18em",
        opacity: showButton ? 0 : (lineIndex >= 0 ? 0.7 : 0),
        transition: "opacity 0.8s ease",
        textAlign: "center",
        pointerEvents: "none",
        userSelect: "none",
      }}>
        {inputMode === "gp" ? "(A) — пропустить" : "Нажмите любую клавишу или кликните — пропустить"}
      </div>

      {/* Controls hint — shown after button appears */}
      <div style={{
        position: "absolute",
        bottom: "28px",
        color: "#252545",
        fontSize: "0.65rem",
        letterSpacing: "0.18em",
        opacity: showButton ? 1 : 0,
        transition: "opacity 1s ease 0.4s",
        textAlign: "center",
        pointerEvents: "none",
        userSelect: "none",
      }}>
        {inputMode === "gp"
          ? "◎ — движение  ·  (A) — взаимодействие  ·  LB/RB — смена слоя"
          : "WASD / ↑↓←→ — движение  ·  E — взаимодействие  ·  Tab — смена слоя"}
      </div>
    </div>
  );
}
