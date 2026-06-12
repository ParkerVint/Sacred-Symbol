import { useState } from "react";
import TitleScreen from "./screens/TitleScreen";
import GameScreen from "./screens/GameScreen";
import FinalScreen from "./screens/FinalScreen";

type AppPhase = "title" | "game" | "final";

export default function App() {
  const [phase, setPhase] = useState<AppPhase>("title");
  const [key, setKey] = useState(0);

  const handleStart = () => setPhase("game");
  const handleFinish = () => setPhase("final");
  const handleRestart = () => {
    setKey(k => k + 1);
    setPhase("title");
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        background: "#080810",
      }}
    >
      {phase === "title" && <TitleScreen onStart={handleStart} />}
      {phase === "game" && <GameScreen key={key} onFinish={handleFinish} />}
      {phase === "final" && <FinalScreen onRestart={handleRestart} />}
    </div>
  );
}
