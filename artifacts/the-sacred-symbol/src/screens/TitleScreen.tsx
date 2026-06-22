import { useCallback, useEffect, useRef, useState } from "react";
import { pollGamepad } from "../game/gamepadUtil";
import { initAudio, startAmbient } from "../game/audioEngine";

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
  const audioReadyRef = useRef(false);

  useEffect(() => { onStartRef.current = onStart; }, [onStart]);
  useEffect(() => { showButtonRef.current = showButton; }, [showButton]);

  // Init audio + ambient on first user interaction
  const activateAudio = useCallback(() => {
    if (!audioReadyRef.current) {
      audioReadyRef.current = true;
      initAudio();
      startAmbient();
    }
  }, []);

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

  // Keyboard: any key → skip intro or start
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      setInputMode("kb");
      activateAudio();
      if (showButtonRef.current) {
        onStartRef.current();
      } else {
        skipToButton();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [skipToButton, activateAudio]);

  // Click anywhere on the screen
  const handleScreenClick = useCallback(() => {
    setInputMode("kb");
    activateAudio();
    if (showButtonRef.current) {
      onStartRef.current();
    } else {
      skipToButton();
    }
  }, [skipToButton, activateAudio]);

  // Gamepad RAF loop
  useEffect(() => {
    const loop = () => {
      const gp = pollGamepad();
      if (gp.connected) {
        if (gp.moveX !== 0 || gp.moveY !== 0 || gp.justAction || gp.justLayerPrev || gp.justLayerNext) {
          setInputMode("gp");
        }
        if (gp.justAction) {
          activateAudio();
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
  }, [skipToButton, activateAudio]);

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
        fontFamily: "'Space Mono', 'Courier New', monospace",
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

      {/* Historical archival ornament — bottom-right corner
          A neutral geometric mandala referencing ancient manuscript traditions:
          concentric circles with radial divisions — found universally across
          cultures as a symbol of cosmic order and knowledge.
          Used here as archival decor only, very faint. */}
      <svg
        viewBox="0 0 200 200"
        style={{
          position: "absolute",
          bottom: -30,
          right: -30,
          width: 260,
          height: 260,
          opacity: 0.045,
          pointerEvents: "none",
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer ring with tick marks */}
        <circle cx="100" cy="100" r="90" fill="none" stroke="#a080d0" strokeWidth="0.8" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="#a080d0" strokeWidth="0.5" />
        <circle cx="100" cy="100" r="54" fill="none" stroke="#a080d0" strokeWidth="0.5" />
        <circle cx="100" cy="100" r="36" fill="none" stroke="#a080d0" strokeWidth="0.5" />
        <circle cx="100" cy="100" r="18" fill="none" stroke="#a080d0" strokeWidth="0.5" />
        {/* 12 radial divisions */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const x1 = 100 + Math.cos(a) * 18;
          const y1 = 100 + Math.sin(a) * 18;
          const x2 = 100 + Math.cos(a) * 90;
          const y2 = 100 + Math.sin(a) * 90;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a080d0" strokeWidth="0.4" />;
        })}
        {/* Small tick marks on outer ring */}
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i * 10 * Math.PI) / 180;
          const r1 = i % 3 === 0 ? 82 : 86;
          const x1 = 100 + Math.cos(a) * r1;
          const y1 = 100 + Math.sin(a) * r1;
          const x2 = 100 + Math.cos(a) * 90;
          const y2 = 100 + Math.sin(a) * 90;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a080d0" strokeWidth="0.5" />;
        })}
        {/* Inner geometric star */}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i * 60 * Math.PI) / 180;
          const a2 = ((i * 60 + 30) * Math.PI) / 180;
          return (
            <line key={i}
              x1={100 + Math.cos(a) * 36} y1={100 + Math.sin(a) * 36}
              x2={100 + Math.cos(a2 + Math.PI) * 36} y2={100 + Math.sin(a2 + Math.PI) * 36}
              stroke="#a080d0" strokeWidth="0.5"
            />
          );
        })}
        {/* Small center point */}
        <circle cx="100" cy="100" r="2" fill="#a080d0" />
      </svg>

      {/* Second, smaller ornament — top-left, different rotation */}
      <svg
        viewBox="0 0 120 120"
        style={{
          position: "absolute",
          top: -20,
          left: -20,
          width: 160,
          height: 160,
          opacity: 0.03,
          pointerEvents: "none",
          transform: "rotate(15deg)",
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="60" cy="60" r="55" fill="none" stroke="#8070c0" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="40" fill="none" stroke="#8070c0" strokeWidth="0.5" />
        <circle cx="60" cy="60" r="25" fill="none" stroke="#8070c0" strokeWidth="0.5" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          return (
            <line key={i}
              x1={60 + Math.cos(a) * 25} y1={60 + Math.sin(a) * 25}
              x2={60 + Math.cos(a) * 55} y2={60 + Math.sin(a) * 55}
              stroke="#8070c0" strokeWidth="0.4"
            />
          );
        })}
        <circle cx="60" cy="60" r="1.5" fill="#8070c0" />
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
        onClick={e => { e.stopPropagation(); activateAudio(); onStart(); }}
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

      {/* Skip hint — during intro */}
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
        {inputMode === "gp" ? "(A) — пропустить" : "Любая клавиша или клик — пропустить"}
      </div>

      {/* Controls hint — after button appears */}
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
