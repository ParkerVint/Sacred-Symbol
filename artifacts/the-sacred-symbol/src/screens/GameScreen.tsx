import { useEffect, useRef, useCallback, useState } from "react";
import type { GameState } from "../game/types";
import {
  TILE_SIZE, MAP_W, MAP_H, MAP_BASE, ITEMS, PLAYER_START, isWall, getTile
} from "../game/mapData";
import {
  DIALOGUES, GLYPH_SYMBOLS, CORRECT_ORDER, ITEM_HINTS
} from "../game/content";

// ── helpers ──────────────────────────────────────────────────────────────────
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function tileToPixel(t: number) {
  return t * TILE_SIZE + TILE_SIZE / 2;
}

// ── initial state ─────────────────────────────────────────────────────────────
function initState(): GameState {
  return {
    phase: "playing",
    collectedIds: new Set(),
    activatedGlyphs: [],
    hasArtifact: false,
    echoVision: false,
    puzzleSolved: false,
    doorOpen: false,
    activeDialogue: null,
    pendingDialogue: null,
  };
}

// ── dialog component ──────────────────────────────────────────────────────────
interface DialogProps {
  dialogueKey: string;
  pageIndex: number;
  onNext: () => void;
  onClose: () => void;
}

function DialogBox({ dialogueKey, pageIndex, onNext, onClose }: DialogProps) {
  const d = DIALOGUES[dialogueKey];
  if (!d) return null;
  const isLast = pageIndex >= d.pages.length - 1;
  return (
    <div style={{
      position: "absolute",
      bottom: "30px",
      left: "50%",
      transform: "translateX(-50%)",
      width: "min(680px, 92vw)",
      background: "rgba(8,8,16,0.95)",
      border: "1px solid rgba(100,80,180,0.35)",
      padding: "20px 24px",
      fontFamily: "'Courier New', Courier, monospace",
      boxShadow: "0 0 40px rgba(60,40,120,0.4)",
      animation: "dialogIn 0.2s ease",
    }}>
      <div style={{ color: "#6060a0", fontSize: "0.65rem", letterSpacing: "0.25em", marginBottom: "10px", textTransform: "uppercase" }}>
        {d.title}
        <span style={{ float: "right", color: "#404060" }}>{pageIndex + 1}/{d.pages.length}</span>
      </div>
      <p style={{ color: "#c8c8e0", fontSize: "0.88rem", lineHeight: "1.8", letterSpacing: "0.04em", margin: 0, minHeight: "60px" }}>
        {d.pages[pageIndex]}
      </p>
      <div style={{ marginTop: "16px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
        {isLast ? (
          <button onClick={onClose} style={btnStyle("#a080d8")}>закрыть [E]</button>
        ) : (
          <button onClick={onNext} style={btnStyle("#6080c0")}>далее [E]</button>
        )}
      </div>
    </div>
  );
}

function btnStyle(color: string) {
  return {
    fontFamily: "'Courier New', Courier, monospace",
    background: "transparent",
    border: `1px solid ${color}60`,
    color,
    padding: "6px 18px",
    fontSize: "0.72rem",
    letterSpacing: "0.18em",
    cursor: "pointer",
  } as React.CSSProperties;
}

// ── echo vision notification ──────────────────────────────────────────────────
function EchoNotif({ visible }: { visible: boolean }) {
  return (
    <div style={{
      position: "absolute",
      top: "30px",
      left: "50%",
      transform: "translateX(-50%)",
      fontFamily: "'Courier New', Courier, monospace",
      color: "#60c0ff",
      fontSize: "0.75rem",
      letterSpacing: "0.22em",
      textTransform: "uppercase",
      opacity: visible ? 1 : 0,
      transition: "opacity 0.8s ease",
      pointerEvents: "none",
      textShadow: "0 0 20px rgba(96,192,255,0.8)",
    }}>
      ◈ эхо-зрение активировано
    </div>
  );
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function HUD({ state, nearbyHint }: { state: GameState; nearbyHint: string | null }) {
  const notesCount = ITEMS.filter(it => it.type === "note" && state.collectedIds.has(it.id)).length;
  const totalNotes = ITEMS.filter(it => it.type === "note").length;

  return (
    <>
      {/* Top left status */}
      <div style={{
        position: "absolute",
        top: "16px",
        left: "20px",
        fontFamily: "'Courier New', Courier, monospace",
        color: "#404060",
        fontSize: "0.65rem",
        letterSpacing: "0.18em",
        lineHeight: "1.9",
        pointerEvents: "none",
        userSelect: "none",
      }}>
        <div>ЗАПИСИ: {notesCount}/{totalNotes}</div>
        {state.puzzleSolved && <div style={{ color: "#5080a0" }}>✓ МЕТКИ АКТИВИРОВАНЫ</div>}
        {state.hasArtifact && <div style={{ color: "#7050a0" }}>✓ СИМВОЛ НАЙДЕН</div>}
        {state.echoVision && <div style={{ color: "#4090b0" }}>✓ ЭХО-ЗРЕНИЕ</div>}
      </div>

      {/* Nearby item hint */}
      {nearbyHint && (
        <div style={{
          position: "absolute",
          bottom: "100px",
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#8080c0",
          fontSize: "0.72rem",
          letterSpacing: "0.2em",
          pointerEvents: "none",
          animation: "fadeHint 0.3s ease",
        }}>
          {nearbyHint}
        </div>
      )}

      {/* Controls reminder */}
      <div style={{
        position: "absolute",
        bottom: "14px",
        right: "18px",
        fontFamily: "'Courier New', Courier, monospace",
        color: "#252540",
        fontSize: "0.6rem",
        letterSpacing: "0.14em",
        lineHeight: "1.8",
        textAlign: "right",
        pointerEvents: "none",
        userSelect: "none",
      }}>
        <div>WASD / ↑↓←→  двигаться</div>
        <div>E  взаимодействие</div>
      </div>
    </>
  );
}

// ── canvas renderer ───────────────────────────────────────────────────────────
interface PlayerAnim {
  worldX: number;
  worldY: number;
  targetX: number;
  targetY: number;
  moving: boolean;
  tx: number;
  ty: number;
}

// ── main component ────────────────────────────────────────────────────────────
interface GameScreenProps {
  onFinish: () => void;
}

export default function GameScreen({ onFinish }: GameScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>(initState);
  const gameStateRef = useRef<GameState>(gameState);
  const playerRef = useRef<PlayerAnim>({
    worldX: tileToPixel(PLAYER_START.tx),
    worldY: tileToPixel(PLAYER_START.ty),
    targetX: tileToPixel(PLAYER_START.tx),
    targetY: tileToPixel(PLAYER_START.ty),
    moving: false,
    tx: PLAYER_START.tx,
    ty: PLAYER_START.ty,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const echoNotifRef = useRef(false);
  const [showEchoNotif, setShowEchoNotif] = useState(false);
  const [nearbyHint, setNearbyHint] = useState<string | null>(null);
  const [glyphsActivatedDisplay, setGlyphsActivatedDisplay] = useState<string[]>([]);

  // Keep ref in sync
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // ── update state helper ──
  const updateState = useCallback((updater: (prev: GameState) => GameState) => {
    setGameState(prev => {
      const next = updater(prev);
      gameStateRef.current = next;
      return next;
    });
  }, []);

  // ── nearby item detection ──
  const getNearbyItem = useCallback(() => {
    const { tx, ty } = playerRef.current;
    const state = gameStateRef.current;
    for (const item of ITEMS) {
      if (Math.abs(item.tx - tx) <= 1 && Math.abs(item.ty - ty) <= 1) {
        if (item.echoOnly && !state.echoVision) continue;
        if (state.collectedIds.has(item.id) && item.type !== "glyph" && item.type !== "final_door" && item.type !== "echo_figure" && item.type !== "echo_inscription") continue;
        if (item.type === "glyph" && state.puzzleSolved) continue;
        if (item.type === "artifact" && state.hasArtifact) continue;
        return item;
      }
    }
    return null;
  }, []);

  // ── handle interact ──
  const handleInteract = useCallback(() => {
    const state = gameStateRef.current;
    if (state.activeDialogue !== null) {
      // Advance or close dialogue
      const d = DIALOGUES[state.activeDialogue.key];
      if (!d) return;
      if (state.activeDialogue.pageIndex < d.pages.length - 1) {
        updateState(s => ({
          ...s,
          activeDialogue: { key: s.activeDialogue!.key, pageIndex: s.activeDialogue!.pageIndex + 1 }
        }));
      } else {
        // Close dialogue + run pending action
        const pending = state.pendingDialogue;
        updateState(s => ({ ...s, activeDialogue: null, pendingDialogue: null }));
        if (pending?.onClose) pending.onClose();
      }
      return;
    }

    const item = getNearbyItem();
    if (!item) return;

    if (item.type === "note" || item.type === "echo_figure" || item.type === "echo_inscription") {
      updateState(s => ({
        ...s,
        collectedIds: new Set([...s.collectedIds, item.id]),
        activeDialogue: { key: item.id, pageIndex: 0 },
        pendingDialogue: { key: item.id },
      }));
    }

    if (item.type === "glyph" && !state.puzzleSolved) {
      const alreadyActivated = state.activatedGlyphs.includes(item.id);
      if (alreadyActivated) return;

      const newGlyphs = [...state.activatedGlyphs, item.id];
      setGlyphsActivatedDisplay(newGlyphs);

      if (newGlyphs.length === 3) {
        // Check correctness
        const correct = CORRECT_ORDER.every((id, i) => newGlyphs[i] === id);
        if (correct) {
          updateState(s => ({
            ...s,
            activatedGlyphs: newGlyphs,
            puzzleSolved: true,
            doorOpen: true,
            activeDialogue: { key: "glyph_solved", pageIndex: 0 },
            pendingDialogue: { key: "glyph_solved" },
          }));
          setGlyphsActivatedDisplay([]);
        } else {
          updateState(s => ({
            ...s,
            activatedGlyphs: [], // reset
            activeDialogue: { key: "glyph_wrong", pageIndex: 0 },
            pendingDialogue: { key: "glyph_wrong" },
          }));
          setGlyphsActivatedDisplay([]);
        }
      } else {
        // First interaction: show tutorial if first glyph
        if (newGlyphs.length === 1 && state.collectedIds.size === 0) {
          updateState(s => ({
            ...s,
            activatedGlyphs: newGlyphs,
            activeDialogue: { key: "glyph_interact", pageIndex: 0 },
            pendingDialogue: { key: "glyph_interact" },
          }));
        } else {
          updateState(s => ({
            ...s,
            activatedGlyphs: newGlyphs,
          }));
        }
      }
    }

    if (item.type === "artifact" && !state.hasArtifact) {
      updateState(s => ({
        ...s,
        hasArtifact: true,
        collectedIds: new Set([...s.collectedIds, item.id]),
        activeDialogue: { key: "artifact", pageIndex: 0 },
        pendingDialogue: {
          key: "artifact",
          onClose: () => {
            updateState(ss => ({ ...ss, echoVision: true }));
            if (!echoNotifRef.current) {
              echoNotifRef.current = true;
              setShowEchoNotif(true);
              setTimeout(() => setShowEchoNotif(false), 4000);
            }
          }
        },
      }));
    }

    if (item.type === "final_door" && state.hasArtifact) {
      updateState(s => ({
        ...s,
        activeDialogue: { key: "final_door", pageIndex: 0 },
        pendingDialogue: {
          key: "final_door",
          onClose: () => onFinish(),
        },
      }));
    }
  }, [getNearbyItem, updateState, onFinish]);

  // ── key handling ──
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d","e","E"].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === "e" || e.key === "E") {
        handleInteract();
        return;
      }

      keysRef.current.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => { keysRef.current.delete(e.key); };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [handleInteract]);

  // ── canvas drawing ──
  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number, state: GameState) => {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    const camX = Math.round(playerRef.current.worldX - cw / 2);
    const camY = Math.round(playerRef.current.worldY - ch / 2);

    ctx.clearRect(0, 0, cw, ch);

    // Background
    ctx.fillStyle = "#080810";
    ctx.fillRect(0, 0, cw, ch);

    // Draw tiles
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const tile = getTile(tx, ty, state.doorOpen);
        const sx = tx * TILE_SIZE - camX;
        const sy = ty * TILE_SIZE - camY;

        if (tile === 0) {
          ctx.fillStyle = "#0c0c18";
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          // subtle wall top-left highlight
          ctx.fillStyle = "rgba(60,60,100,0.12)";
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        } else if (tile === 1) {
          ctx.fillStyle = "#14142a";
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          // floor grid
          ctx.strokeStyle = "rgba(30,30,60,0.5)";
          ctx.lineWidth = 0.5;
          ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        } else if (tile === 2) {
          // Locked door
          ctx.fillStyle = "#1a0808";
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          const pulse = 0.5 + 0.5 * Math.sin(t * 0.003);
          ctx.fillStyle = `rgba(180,40,40,${0.3 + pulse * 0.3})`;
          ctx.fillRect(sx + 6, sy + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.fillStyle = `rgba(220,60,60,${0.6 + pulse * 0.2})`;
          ctx.font = "16px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("⊗", sx + TILE_SIZE / 2, sy + TILE_SIZE / 2);
        }
      }
    }

    // Echo vision overlay
    if (state.echoVision) {
      const grad = ctx.createRadialGradient(cw/2, ch/2, 0, cw/2, ch/2, Math.max(cw,ch)/1.5);
      grad.addColorStop(0, "rgba(40,80,140,0.04)");
      grad.addColorStop(1, "rgba(20,40,100,0.14)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    }

    // Draw items
    for (const item of ITEMS) {
      if (item.echoOnly && !state.echoVision) continue;

      const sx = item.tx * TILE_SIZE - camX + TILE_SIZE / 2;
      const sy = item.ty * TILE_SIZE - camY + TILE_SIZE / 2;
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.002 + item.tx * 0.7);

      if (item.type === "note" && !state.collectedIds.has(item.id)) {
        // Amber glow note
        ctx.save();
        ctx.shadowColor = "#c8a030";
        ctx.shadowBlur = 14 + pulse * 10;
        ctx.fillStyle = `rgba(200,160,40,${0.7 + pulse * 0.2})`;
        ctx.font = "14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✉", sx, sy);
        ctx.restore();
      }

      if (item.type === "glyph") {
        const activated = state.activatedGlyphs.includes(item.id) || state.puzzleSolved;
        const sym = GLYPH_SYMBOLS[item.id] || "?";
        ctx.save();
        if (activated) {
          ctx.shadowColor = "#60c0ff";
          ctx.shadowBlur = 20 + pulse * 16;
          ctx.fillStyle = `rgba(96,192,255,${0.9 + pulse * 0.08})`;
        } else {
          ctx.shadowColor = "#3060a0";
          ctx.shadowBlur = 8 + pulse * 6;
          ctx.fillStyle = `rgba(60,100,180,${0.5 + pulse * 0.2})`;
        }
        ctx.font = `${activated ? 18 : 14}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sym, sx, sy);
        ctx.restore();
      }

      if (item.type === "artifact" && !state.hasArtifact) {
        ctx.save();
        ctx.shadowColor = "#b080ff";
        ctx.shadowBlur = 22 + pulse * 18;
        const angle = t * 0.001;
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.fillStyle = `rgba(180,128,255,${0.85 + pulse * 0.1})`;
        ctx.font = "20px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✦", 0, 0);
        ctx.restore();
      }

      if ((item.type === "echo_figure" || item.type === "echo_inscription") && state.echoVision) {
        ctx.save();
        ctx.globalAlpha = 0.35 + pulse * 0.2;
        ctx.shadowColor = "#60b8ff";
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#80c8ff";
        ctx.font = item.type === "echo_figure" ? "22px monospace" : "13px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.type === "echo_figure" ? "👤" : "✦", sx, sy);
        ctx.restore();
      }

      if (item.type === "final_door" && state.hasArtifact) {
        ctx.save();
        ctx.shadowColor = "#fff0a0";
        ctx.shadowBlur = 20 + pulse * 14;
        ctx.fillStyle = `rgba(255,230,120,${0.7 + pulse * 0.25})`;
        ctx.font = "20px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("◈", sx, sy);
        ctx.restore();
      }
    }

    // Draw room labels (faint background text)
    ctx.save();
    ctx.font = "9px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(60,60,100,0.25)";
    const labels = [
      { tx: 9, ty: 2,  text: "СЕВЕРНЫЙ ЗАЛ" },
      { tx: 11, ty: 9, text: "ЦЕНТРАЛЬНЫЙ ЗАЛ" },
      { tx: 9, ty: 17, text: state.doorOpen ? "СКРЫТЫЙ ЧЕРТОГ" : "" },
    ];
    for (const l of labels) {
      if (!l.text) continue;
      ctx.fillText(l.text, l.tx * TILE_SIZE - camX + TILE_SIZE/2, l.ty * TILE_SIZE - camY + TILE_SIZE/2);
    }
    ctx.restore();

    // Draw player
    const px = playerRef.current.worldX - camX;
    const py = playerRef.current.worldY - camY;
    ctx.save();
    ctx.shadowColor = "#e0e0ff";
    ctx.shadowBlur = 14 + 6 * Math.sin(t * 0.0015);
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(230,230,255,0.95)";
    ctx.fill();
    // Inner dot
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#a0a0d0";
    ctx.fill();
    ctx.restore();

    // Vignette
    const vig = ctx.createRadialGradient(cw/2, ch/2, cw*0.3, cw/2, ch/2, cw*0.75);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, ch);
  }, []);

  // ── main game loop ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const MOVE_SPEED = 0.18;

    let lastMoveTime = 0;
    const MOVE_COOLDOWN = 130; // ms

    const loop = (timestamp: number) => {
      timeRef.current = timestamp;
      const state = gameStateRef.current;
      const ctx = canvas.getContext("2d")!;

      // Movement — only when no dialogue
      if (state.activeDialogue === null && !playerRef.current.moving) {
        const now = timestamp;
        if (now - lastMoveTime > MOVE_COOLDOWN) {
          let dx = 0, dy = 0;
          const keys = keysRef.current;
          if (keys.has("ArrowLeft") || keys.has("a")) dx = -1;
          else if (keys.has("ArrowRight") || keys.has("d")) dx = 1;
          else if (keys.has("ArrowUp") || keys.has("w")) dy = -1;
          else if (keys.has("ArrowDown") || keys.has("s")) dy = 1;

          if (dx !== 0 || dy !== 0) {
            const newTx = playerRef.current.tx + dx;
            const newTy = playerRef.current.ty + dy;
            if (!isWall(newTx, newTy, state.doorOpen)) {
              playerRef.current.tx = newTx;
              playerRef.current.ty = newTy;
              playerRef.current.targetX = tileToPixel(newTx);
              playerRef.current.targetY = tileToPixel(newTy);
              playerRef.current.moving = true;
              lastMoveTime = now;
            }
          }
        }
      }

      // Smooth position interpolation
      if (playerRef.current.moving) {
        playerRef.current.worldX = lerp(playerRef.current.worldX, playerRef.current.targetX, MOVE_SPEED);
        playerRef.current.worldY = lerp(playerRef.current.worldY, playerRef.current.targetY, MOVE_SPEED);
        const distX = Math.abs(playerRef.current.worldX - playerRef.current.targetX);
        const distY = Math.abs(playerRef.current.worldY - playerRef.current.targetY);
        if (distX < 0.8 && distY < 0.8) {
          playerRef.current.worldX = playerRef.current.targetX;
          playerRef.current.worldY = playerRef.current.targetY;
          playerRef.current.moving = false;
        }
      }

      // Nearby item hint
      const nearby = getNearbyItem();
      const hintText = nearby ? (ITEM_HINTS[nearby.id] || null) : null;
      setNearbyHint(hintText);

      // Draw
      draw(ctx, timestamp, state);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw, getNearbyItem]);

  // ── canvas resize ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const container = canvas.parentElement!;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const currentDialogue = gameState.activeDialogue
    ? DIALOGUES[gameState.activeDialogue.key]
    : null;

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: "#080810", overflow: "hidden" }}>
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />

      <HUD state={gameState} nearbyHint={nearbyHint} />
      <EchoNotif visible={showEchoNotif} />

      {/* Glyph progress indicator */}
      {glyphsActivatedDisplay.length > 0 && !gameState.puzzleSolved && (
        <div style={{
          position: "absolute",
          top: "16px",
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#5080c0",
          fontSize: "1.1rem",
          letterSpacing: "0.3em",
          pointerEvents: "none",
          textShadow: "0 0 12px rgba(80,128,200,0.7)",
        }}>
          {glyphsActivatedDisplay.map(id => GLYPH_SYMBOLS[id] || "?").join(" ")}
        </div>
      )}

      {/* Dialogue overlay */}
      {gameState.activeDialogue && currentDialogue && (
        <DialogBox
          dialogueKey={gameState.activeDialogue.key}
          pageIndex={gameState.activeDialogue.pageIndex}
          onNext={() => updateState(s => ({
            ...s,
            activeDialogue: { key: s.activeDialogue!.key, pageIndex: s.activeDialogue!.pageIndex + 1 }
          }))}
          onClose={() => {
            const pending = gameState.pendingDialogue;
            updateState(s => ({ ...s, activeDialogue: null, pendingDialogue: null }));
            if (pending?.onClose) pending.onClose();
          }}
        />
      )}

      <style>{`
        @keyframes dialogIn {
          from { opacity: 0; transform: translateX(-50%) translateY(10px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes fadeHint {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
