import { useEffect, useRef, useState } from "react";
import { pollGamepad } from "../game/gamepadUtil";

interface FinalScreenProps {
  onRestart: () => void;
}

const CHOICES = [
  { key: "a", text: "В самом символе — в его изначальной форме и происхождении" },
  { key: "b", text: "В том, кто смотрит — каждый создаёт смысл заново" },
  { key: "c", text: "В пространстве между символом и наблюдателем — в акте встречи" },
  { key: "d", text: "Нигде. Смысл — это иллюзия, которую мы создаём, чтобы выжить" },
  { key: "e", text: "Не знаю. Вопрос важнее любого ответа" },
];

const ENDINGS: Record<string, { lines: string[]; color: string }> = {
  a: {
    color: "#c8a030",
    lines: [
      "Ты веришь, что у знаков есть собственная природа, независимая от наблюдателя.",
      "Основательница архива писала: «Это утешительная мысль. Она даёт нам ощущение, что истина существует до нас.»",
      "«Но именно эта вера позволила многим объявить своё толкование единственно верным.»",
      "Это тоже интерпретация.",
    ],
  },
  b: {
    color: "#60b0ff",
    lines: [
      "Ты веришь, что смысл рождается только в акте восприятия.",
      "Ткачиха, чей голос ты слышал, прожила жизнь с узором, который ей передала мать.",
      "Для неё смысл не был создан заново — он был унаследован, прожит, вплетён в годы.",
      "Это тоже интерпретация.",
    ],
  },
  c: {
    color: "#9a50d0",
    lines: [
      "Ты видишь смысл как отношение, а не как свойство или акт.",
      "Библиотекарь XII века провёл жизнь в этом «пространстве между» — изучая голоса, не выбирая среди них.",
      "Он не нашёл ответа. Но вопрос держал его в движении сорок лет.",
      "Это тоже интерпретация.",
    ],
  },
  d: {
    color: "#606080",
    lines: [
      "Возможно. Но основательница архива возразила бы: иллюзии, в которые верят миллионы, меняют реальность.",
      "Символ, который «всего лишь иллюзия», разрушил торговый союз. Объединил народы. Стал инструментом ужаса.",
      "Называть это иллюзией — значит недооценивать силу коллективного воображения.",
      "Это тоже интерпретация.",
    ],
  },
  e: {
    color: "#80c8a0",
    lines: [
      "Путешественник, чей голос ты слышал, пришёл к тому же после сорока лет странствий.",
      "«Я перестал искать ответ,» — писал он. — «Но я не перестал искать.»",
      "Архив был создан не для ответов. Он был создан для людей, которые не перестают спрашивать.",
      "Добро пожаловать в архив.",
    ],
  },
};

export default function FinalScreen({ onRestart }: FinalScreenProps) {
  const [phase, setPhase] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [showEnding, setShowEnding] = useState(false);
  const [showRestart, setShowRestart] = useState(false);
  const [inputMode, setInputMode] = useState<"kb" | "gp">("kb");

  const rafRef = useRef(0);
  const phaseRef = useRef(0);
  const choiceRef = useRef<string | null>(null);
  const selectedRef = useRef(0);
  const inputModeRef = useRef<"kb" | "gp">("kb");

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { choiceRef.current = choice; }, [choice]);
  useEffect(() => { selectedRef.current = selectedIdx; }, [selectedIdx]);
  useEffect(() => { inputModeRef.current = inputMode; }, [inputMode]);

  // Phase timers
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 600);
    const t2 = setTimeout(() => setPhase(2), 1800);
    const t3 = setTimeout(() => setPhase(3), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  // Gamepad loop
  useEffect(() => {
    const loop = () => {
      const gp = pollGamepad();
      if (!gp.connected) { rafRef.current = requestAnimationFrame(loop); return; }

      if (gp.connected) setInputMode("gp");

      if (!choiceRef.current && phaseRef.current >= 3) {
        if (gp.justLayerNext || gp.moveY > 0.5) {
          setSelectedIdx(i => Math.min(i + 1, CHOICES.length - 1));
        }
        if (gp.justLayerPrev || gp.moveY < -0.5) {
          setSelectedIdx(i => Math.max(i - 1, 0));
        }
        if (gp.justAction) {
          confirmChoice(CHOICES[selectedRef.current].key);
        }
      }

      if (choiceRef.current && showRestart && gp.justAction) {
        onRestart();
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRestart, onRestart]);

  // Keyboard navigation
  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if (!choice && phase >= 3) {
        if (e.key === "ArrowDown" || e.key === "s") {
          e.preventDefault();
          setSelectedIdx(i => Math.min(i + 1, CHOICES.length - 1));
          setInputMode("kb");
        }
        if (e.key === "ArrowUp" || e.key === "w") {
          e.preventDefault();
          setSelectedIdx(i => Math.max(i - 1, 0));
          setInputMode("kb");
        }
        if (e.key === "Enter" || e.key === "e" || e.key === "E") {
          e.preventDefault();
          confirmChoice(CHOICES[selectedIdx].key);
        }
      }
      if (choice && showRestart && (e.key === "Enter" || e.key === "r")) {
        onRestart();
      }
    };
    window.addEventListener("keydown", dn);
    return () => window.removeEventListener("keydown", dn);
  }, [choice, phase, selectedIdx, showRestart, onRestart]);

  const confirmChoice = (key: string) => {
    if (choiceRef.current) return;
    setChoice(key);
    choiceRef.current = key;
    setTimeout(() => setShowEnding(true), 400);
    setTimeout(() => setShowRestart(true), 2600);
  };

  const ending = choice ? ENDINGS[choice] : null;
  const interactHint = inputMode === "gp" ? "(A)" : "[Enter]";
  const navHint = inputMode === "gp" ? "◎ выбор · (A) подтвердить" : "↑↓ выбор · Enter подтвердить";

  return (
    <div style={{
      width: "100%", height: "100%",
      background: "radial-gradient(ellipse at 50% 50%, #0e0e1e 0%, #07070f 70%)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "40px 20px", position: "relative", overflow: "hidden",
      fontFamily: "'Space Mono', 'Courier New', monospace",
    }}>
      {/* Background grid */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.04 }}>
        <defs>
          <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0L0 0 0 40" fill="none" stroke="#4050a0" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)" />
      </svg>

      <div style={{ maxWidth: 640, width: "100%", position: "relative" }}>
        {/* Symbol */}
        <div style={{
          textAlign: "center", fontSize: 40, marginBottom: 28,
          opacity: phase >= 1 ? 1 : 0, transition: "opacity 1.2s ease",
          color: "#6060a0",
          filter: "drop-shadow(0 0 12px rgba(100,80,180,0.5))",
        }}>
          ✦
        </div>

        {/* Question */}
        <div style={{ opacity: phase >= 2 ? 1 : 0, transition: "opacity 1.2s ease", marginBottom: 36 }}>
          <p style={{
            color: "#404060", fontSize: "0.65rem", letterSpacing: "0.28em",
            textTransform: "uppercase", marginBottom: 14, textAlign: "center",
          }}>
            финальный вопрос архива
          </p>
          <p style={{
            color: "#b8b8d8", fontSize: "clamp(0.9rem, 2vw, 1.05rem)",
            lineHeight: 1.9, textAlign: "center", letterSpacing: "0.05em",
          }}>
            Один и тот же знак. Тысяча разных значений.
            <br />
            <span style={{ color: "#8870c8" }}>Где живёт смысл символа?</span>
          </p>
        </div>

        {/* Choices */}
        {!choice && (
          <div style={{
            opacity: phase >= 3 ? 1 : 0, transition: "opacity 1.2s ease",
            display: "flex", flexDirection: "column", gap: 8,
          }}>
            {CHOICES.map((opt, i) => {
              const isSelected = i === selectedIdx;
              return (
                <button
                  key={opt.key}
                  onClick={() => confirmChoice(opt.key)}
                  onMouseEnter={() => { setSelectedIdx(i); setInputMode("kb"); }}
                  style={{
                    fontFamily: "'Space Mono', 'Courier New', monospace",
                    background: isSelected ? "rgba(40,30,65,0.9)" : "rgba(14,14,26,0.8)",
                    border: `1px solid ${isSelected ? "rgba(140,100,220,0.55)" : "rgba(60,50,110,0.25)"}`,
                    color: isSelected ? "#c0a8e8" : "#706898",
                    padding: "13px 18px",
                    fontSize: "0.84rem", letterSpacing: "0.06em",
                    textAlign: "left", cursor: "pointer",
                    transition: "all 0.15s ease",
                    outline: "none",
                  }}
                >
                  {isSelected && <span style={{ color: "#7850c0", marginRight: 8 }}>›</span>}
                  {opt.text}
                </button>
              );
            })}

            <p style={{
              color: "#252545", fontSize: "0.62rem", letterSpacing: "0.18em",
              textAlign: "center", marginTop: 4,
            }}>
              {navHint}
            </p>
          </div>
        )}

        {/* Ending */}
        {showEnding && ending && (
          <div style={{
            border: `1px solid ${ending.color}28`,
            padding: "22px 24px",
            background: "rgba(8,8,16,0.85)",
            animation: "fadeUp 0.8s ease",
          }}>
            {ending.lines.map((line, i) => (
              <p key={i} style={{
                color: i === ending.lines.length - 1 ? "#505068" : ending.color,
                fontSize: "0.86rem", lineHeight: 1.9,
                letterSpacing: "0.04em", marginBottom: i < ending.lines.length - 1 ? 12 : 0,
              }}>
                {line}
              </p>
            ))}
          </div>
        )}

        {/* Restart */}
        {showRestart && (
          <div style={{ marginTop: 32, textAlign: "center", animation: "fadeUp 0.8s ease" }}>
            <p style={{ color: "#252540", fontSize: "0.65rem", letterSpacing: "0.22em", marginBottom: 16 }}>
              — конец —
            </p>
            <button
              onClick={onRestart}
              style={{
                fontFamily: "'Space Mono', 'Courier New', monospace",
                background: "transparent",
                border: "1px solid rgba(80,60,140,0.28)",
                color: "#504070", padding: "9px 28px",
                fontSize: "0.7rem", letterSpacing: "0.22em",
                textTransform: "uppercase", cursor: "pointer",
                transition: "all 0.25s ease",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "rgba(140,100,220,0.5)";
                e.currentTarget.style.color = "#9070c0";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "rgba(80,60,140,0.28)";
                e.currentTarget.style.color = "#504070";
              }}
            >
              {interactHint} начать заново
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(10px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </div>
  );
}
