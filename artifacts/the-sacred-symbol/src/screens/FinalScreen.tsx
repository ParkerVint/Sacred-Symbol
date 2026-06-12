import { useEffect, useState } from "react";

interface FinalScreenProps {
  onRestart: () => void;
}

export default function FinalScreen({ onRestart }: FinalScreenProps) {
  const [phase, setPhase] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [showEnd, setShowEnd] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 800);
    const t2 = setTimeout(() => setPhase(2), 2000);
    const t3 = setTimeout(() => setPhase(3), 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  const handleChoice = (c: string) => {
    setChoice(c);
    setTimeout(() => setShowEnd(true), 2000);
  };

  const endings: Record<string, { text: string; color: string }> = {
    a: {
      text: "«Смысл символа всегда был задан заранее — его создателем, его историей, его функцией. Мы лишь открываем то, что в нём уже заложено.»\n\nТы веришь, что у знаков есть истинная природа. Это тоже интерпретация.",
      color: "#c8a830"
    },
    b: {
      text: "«Смысл символа полностью создаётся теми, кто его видит. Без наблюдателя нет ни знака, ни значения.»\n\nТы веришь, что смысл возникает в момент восприятия. Это тоже интерпретация.",
      color: "#60c0ff"
    },
    c: {
      text: "«Смысл символа рождается в пространстве между создателем и наблюдателем — ни один из них не владеет им полностью.»\n\nТы веришь, что смысл — это диалог. Это тоже интерпретация.",
      color: "#a080d8"
    },
    d: {
      text: "«Не знаю. Я думал об этом, видел записи, слышал голоса прошлого — и всё равно не уверен.»\n\nНеопределённость — тоже ответ. Возможно, самый честный из всех.",
      color: "#80c8a0"
    }
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at center, #0e0e1e 0%, #080810 70%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background grid */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.04 }}>
        <defs>
          <pattern id="grid2" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#5060a0" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid2)" />
      </svg>

      <div style={{ maxWidth: "620px", width: "100%", position: "relative" }}>
        {/* Symbol */}
        <div style={{
          textAlign: "center",
          fontSize: "48px",
          marginBottom: "32px",
          opacity: phase >= 1 ? 1 : 0,
          transition: "opacity 1.2s ease",
          filter: "drop-shadow(0 0 20px rgba(160,100,255,0.6))",
        }}>
          ✦
        </div>

        {/* Question block */}
        <div style={{
          opacity: phase >= 2 ? 1 : 0,
          transition: "opacity 1.2s ease",
          marginBottom: "40px",
        }}>
          <p style={{
            fontFamily: "'Courier New', Courier, monospace",
            color: "#6060a0",
            fontSize: "0.7rem",
            letterSpacing: "0.25em",
            textTransform: "uppercase",
            marginBottom: "16px",
            textAlign: "center",
          }}>
            Финальный вопрос
          </p>
          <p style={{
            fontFamily: "'Courier New', Courier, monospace",
            color: "#c8c8e0",
            fontSize: "clamp(0.95rem, 2vw, 1.15rem)",
            lineHeight: "1.8",
            textAlign: "center",
            letterSpacing: "0.05em",
          }}>
            Ты держал в руках символ, который видели тысячи людей — и каждый видел что-то своё.
            <br /><br />
            <span style={{ color: "#a080d8" }}>
              Где находится смысл символа?
            </span>
          </p>
        </div>

        {/* Choices */}
        {!choice && (
          <div style={{
            opacity: phase >= 3 ? 1 : 0,
            transition: "opacity 1.2s ease",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}>
            {[
              { key: "a", text: "В самом символе — в его изначальном значении" },
              { key: "b", text: "В том, кто смотрит — каждый создаёт смысл заново" },
              { key: "c", text: "Между символом и наблюдателем — в пространстве встречи" },
              { key: "d", text: "Не знаю. Вопрос важнее любого ответа" },
            ].map(opt => (
              <button
                key={opt.key}
                onClick={() => handleChoice(opt.key)}
                style={{
                  fontFamily: "'Courier New', Courier, monospace",
                  background: "rgba(20,20,35,0.8)",
                  border: "1px solid rgba(100,80,160,0.3)",
                  color: "#9090c0",
                  padding: "14px 20px",
                  fontSize: "0.85rem",
                  letterSpacing: "0.08em",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  lineHeight: "1.5",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget;
                  el.style.borderColor = "rgba(160,100,255,0.7)";
                  el.style.color = "#c8b8e8";
                  el.style.background = "rgba(40,30,60,0.9)";
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget;
                  el.style.borderColor = "rgba(100,80,160,0.3)";
                  el.style.color = "#9090c0";
                  el.style.background = "rgba(20,20,35,0.8)";
                }}
              >
                {opt.text}
              </button>
            ))}
          </div>
        )}

        {/* Response to choice */}
        {choice && (
          <div style={{
            opacity: 1,
            animation: "fadeIn 1s ease",
            border: `1px solid ${endings[choice].color}30`,
            padding: "24px",
            background: "rgba(10,10,20,0.8)",
          }}>
            <p style={{
              fontFamily: "'Courier New', Courier, monospace",
              color: endings[choice].color,
              fontSize: "0.85rem",
              lineHeight: "1.9",
              whiteSpace: "pre-line",
              letterSpacing: "0.04em",
            }}>
              {endings[choice].text}
            </p>
          </div>
        )}

        {/* Restart */}
        {showEnd && (
          <div style={{
            marginTop: "40px",
            textAlign: "center",
            animation: "fadeIn 1s ease",
          }}>
            <p style={{
              fontFamily: "'Courier New', Courier, monospace",
              color: "#404060",
              fontSize: "0.7rem",
              letterSpacing: "0.2em",
              marginBottom: "20px",
            }}>
              — конец —
            </p>
            <button
              onClick={onRestart}
              style={{
                fontFamily: "'Courier New', Courier, monospace",
                background: "transparent",
                border: "1px solid rgba(100,80,160,0.3)",
                color: "#605080",
                padding: "10px 30px",
                fontSize: "0.75rem",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={e => {
                (e.currentTarget).style.borderColor = "rgba(160,100,255,0.5)";
                (e.currentTarget).style.color = "#a080c0";
              }}
              onMouseLeave={e => {
                (e.currentTarget).style.borderColor = "rgba(100,80,160,0.3)";
                (e.currentTarget).style.color = "#605080";
              }}
            >
              Начать заново
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
