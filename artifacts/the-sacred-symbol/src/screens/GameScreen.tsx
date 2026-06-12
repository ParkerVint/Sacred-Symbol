import { useEffect, useRef, useCallback, useState } from "react";
import type { GameState, Layer } from "../game/types";
import {
  TILE_SIZE, MAP_W, MAP_H, ITEMS, PLAYER_START,
  isWall, getTile, ROOM_LABELS, CHAMBER_DECOR,
} from "../game/mapData";
import {
  DIALOGUES, LAYER_NAMES, LAYER_COLORS, ITEM_HINTS,
} from "../game/content";
import { pollGamepad } from "../game/gamepadUtil";

// ── helpers ───────────────────────────────────────────────────────────────────
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const tileCenter = (t: number) => t * TILE_SIZE + TILE_SIZE / 2;

const MAP_PX_W = MAP_W * TILE_SIZE;
const MAP_PX_H = MAP_H * TILE_SIZE;
const MOVE_COOLDOWN = 140; // ms between moves

// ── initial state ─────────────────────────────────────────────────────────────
function initState(): GameState {
  return {
    phase: "playing",
    activeLayer: 0,
    collectedIds: new Set(),
    collectedInsights: new Set(),
    doorOpen: false,
    activeDialogue: null,
    flashMessage: null,
  };
}

// ── item visibility ───────────────────────────────────────────────────────────
function isVisible(item: (typeof ITEMS)[0], state: GameState): boolean {
  if (item.visibleInLayer === "all") return true;
  if (item.visibleInLayer === "synthesis") return state.collectedInsights.size === 3;
  return item.visibleInLayer === state.activeLayer;
}

// ── DialogBox component ───────────────────────────────────────────────────────
function DialogBox({
  dialogKey, pageIndex, inputMode, onNext, onClose,
}: {
  dialogKey: string; pageIndex: number; inputMode: "kb" | "gp";
  onNext: () => void; onClose: () => void;
}) {
  const d = DIALOGUES[dialogKey];
  if (!d) return null;
  const isLast = pageIndex >= d.pages.length - 1;
  const hint = inputMode === "gp" ? "(A) " : "[E] ";
  return (
    <div style={{
      position: "absolute", bottom: 28, left: "50%",
      transform: "translateX(-50%)", width: "min(680px, 92vw)",
      background: "rgba(6,6,14,0.97)",
      border: "1px solid rgba(100,80,180,0.3)",
      padding: "18px 22px",
      fontFamily: "'Courier New', Courier, monospace",
      boxShadow: "0 0 48px rgba(50,30,100,0.5)",
      animation: "dlgIn 0.18s ease",
    }}>
      <div style={{ color: "#4a4a80", fontSize: "0.62rem", letterSpacing: "0.28em", marginBottom: 8 }}>
        {d.title}
        <span style={{ float: "right", color: "#303060" }}>{pageIndex + 1} / {d.pages.length}</span>
      </div>
      <p style={{
        color: "#c0c0dc", fontSize: "0.87rem", lineHeight: "1.85",
        letterSpacing: "0.03em", margin: 0, minHeight: 56,
      }}>
        {d.pages[pageIndex]}
      </p>
      <div style={{ marginTop: 14, textAlign: "right" }}>
        <button
          onClick={isLast ? onClose : onNext}
          style={{
            fontFamily: "'Courier New', Courier, monospace",
            background: "transparent",
            border: `1px solid ${isLast ? "rgba(160,100,255,0.4)" : "rgba(80,120,200,0.35)"}`,
            color: isLast ? "#9070d0" : "#5080b0",
            padding: "5px 18px", fontSize: "0.68rem", letterSpacing: "0.2em", cursor: "pointer",
          }}
        >
          {hint}{isLast ? "закрыть" : "далее"}
        </button>
      </div>
    </div>
  );
}

// ── HUD component ─────────────────────────────────────────────────────────────
function HUD({
  state, nearbyHint, inputMode, flashMsg,
}: {
  state: GameState; nearbyHint: string | null;
  inputMode: "kb" | "gp"; flashMsg: string | null;
}) {
  const lc = LAYER_COLORS[state.activeLayer];
  const tabHint = inputMode === "gp" ? "LB/RB" : "Tab";
  const interactHint = inputMode === "gp" ? "(A)" : "[E]";

  return (
    <>
      {/* Layer indicator — top centre */}
      <div style={{
        position: "absolute", top: 14, left: "50%",
        transform: "translateX(-50%)",
        fontFamily: "'Courier New', Courier, monospace",
        color: lc.accent, fontSize: "0.68rem", letterSpacing: "0.28em",
        textTransform: "uppercase", pointerEvents: "none",
        textShadow: `0 0 14px ${lc.accent}80`,
        transition: "color 0.5s, text-shadow 0.5s",
      }}>
        {LAYER_NAMES[state.activeLayer]}
        <span style={{ color: "#252545", marginLeft: 10 }}>{tabHint}</span>
      </div>

      {/* Insights — top left */}
      <div style={{
        position: "absolute", top: 14, left: 18,
        fontFamily: "'Courier New', Courier, monospace",
        fontSize: "0.62rem", letterSpacing: "0.18em", lineHeight: 2,
        color: "#303058", pointerEvents: "none", userSelect: "none",
      }}>
        <span style={{ color: state.collectedInsights.has(0) ? LAYER_COLORS[0].accent : "#252540" }}>▣ Форма</span>
        {"  "}
        <span style={{ color: state.collectedInsights.has(1) ? LAYER_COLORS[1].accent : "#252540" }}>◎ Значение</span>
        {"  "}
        <span style={{ color: state.collectedInsights.has(2) ? LAYER_COLORS[2].accent : "#252540" }}>∿ Наследие</span>
      </div>

      {/* Flash message — below layer indicator */}
      {flashMsg && (
        <div style={{
          position: "absolute", top: 42, left: "50%",
          transform: "translateX(-50%)",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#c0c0dc", fontSize: "0.7rem", letterSpacing: "0.2em",
          pointerEvents: "none", animation: "flashIn 0.3s ease",
          whiteSpace: "nowrap",
        }}>
          {flashMsg}
        </div>
      )}

      {/* Nearby item hint — above dialogue area */}
      {nearbyHint && (
        <div style={{
          position: "absolute", bottom: 96, left: "50%",
          transform: "translateX(-50%)",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#6868a8", fontSize: "0.7rem", letterSpacing: "0.2em",
          pointerEvents: "none", animation: "hintIn 0.25s ease",
          whiteSpace: "nowrap",
        }}>
          {nearbyHint.replace("[E]", interactHint)}
        </div>
      )}

      {/* Controls — bottom right */}
      <div style={{
        position: "absolute", bottom: 14, right: 18,
        fontFamily: "'Courier New', Courier, monospace",
        color: "#20203a", fontSize: "0.58rem", letterSpacing: "0.14em",
        lineHeight: 1.9, textAlign: "right",
        pointerEvents: "none", userSelect: "none",
      }}>
        {inputMode === "gp" ? (
          <>
            <div>◎ двигаться</div>
            <div>(A) взаимодействие</div>
            <div>LB/RB смена слоя</div>
          </>
        ) : (
          <>
            <div>WASD / ↑↓←→  движение</div>
            <div>E  взаимодействие</div>
            <div>Tab  смена слоя</div>
          </>
        )}
      </div>
    </>
  );
}

// ── main component ────────────────────────────────────────────────────────────
interface Props { onFinish: () => void }

export default function GameScreen({ onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [uiState, setUiState] = useState<GameState>(initState);
  const stateRef = useRef<GameState>(uiState);

  const [nearbyHint, setNearbyHint] = useState<string | null>(null);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<"kb" | "gp">("kb");

  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playerRef = useRef({
    tx: PLAYER_START.tx, ty: PLAYER_START.ty,
    worldX: tileCenter(PLAYER_START.tx),
    worldY: tileCenter(PLAYER_START.ty),
    targetX: tileCenter(PLAYER_START.tx),
    targetY: tileCenter(PLAYER_START.ty),
    moving: false,
  });

  const keysRef = useRef(new Set<string>());
  const lastMoveRef = useRef(0);
  const rafRef = useRef(0);
  const inputModeRef = useRef<"kb" | "gp">("kb");

  // Keep stateRef in sync
  useEffect(() => { stateRef.current = uiState; }, [uiState]);
  useEffect(() => { inputModeRef.current = inputMode; }, [inputMode]);

  // ── flash helper ──────────────────────────────────────────────────────────
  const showFlash = useCallback((msg: string) => {
    setFlashMsg(msg);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashMsg(null), 2800);
  }, []);

  // ── nearby item ───────────────────────────────────────────────────────────
  const getNearbyItem = useCallback(() => {
    const { tx, ty } = playerRef.current;
    const state = stateRef.current;
    for (const item of ITEMS) {
      if (!isVisible(item, state)) continue;
      if (Math.abs(item.tx - tx) > 1 || Math.abs(item.ty - ty) > 1) continue;
      if (state.collectedIds.has(item.id) && item.type !== "final_door" && item.type !== "synthesis_note") continue;
      if (item.type === "insight" && state.collectedInsights.has(item.insightLayer!)) continue;
      return item;
    }
    return null;
  }, []);

  // ── dialogue helpers ──────────────────────────────────────────────────────
  const openDialogue = useCallback((key: string, onClose?: () => void) => {
    setUiState(s => ({ ...s, activeDialogue: { key, pageIndex: 0, onClose } }));
  }, []);

  const advanceDialogue = useCallback(() => {
    setUiState(s => {
      if (!s.activeDialogue) return s;
      const d = DIALOGUES[s.activeDialogue.key];
      if (!d) return s;
      if (s.activeDialogue.pageIndex < d.pages.length - 1) {
        return { ...s, activeDialogue: { ...s.activeDialogue, pageIndex: s.activeDialogue.pageIndex + 1 } };
      }
      // Last page → close
      const cb = s.activeDialogue.onClose;
      if (cb) setTimeout(cb, 0);
      return { ...s, activeDialogue: null };
    });
  }, []);

  const closeDialogue = useCallback(() => {
    setUiState(s => {
      if (!s.activeDialogue) return s;
      const cb = s.activeDialogue.onClose;
      if (cb) setTimeout(cb, 0);
      return { ...s, activeDialogue: null };
    });
  }, []);

  // ── layer switch ──────────────────────────────────────────────────────────
  const switchLayer = useCallback((dir: 1 | -1) => {
    setUiState(s => {
      if (s.activeDialogue) return s;
      const next = ((s.activeLayer + dir + 3) % 3) as Layer;
      showFlash(LAYER_NAMES[next]);
      return { ...s, activeLayer: next };
    });
  }, [showFlash]);

  // ── interact ──────────────────────────────────────────────────────────────
  const handleInteract = useCallback(() => {
    const state = stateRef.current;

    // Advance/close dialogue
    if (state.activeDialogue) {
      advanceDialogue();
      return;
    }

    const item = getNearbyItem();
    if (!item) return;

    const mark = (id: string) =>
      setUiState(s => ({ ...s, collectedIds: new Set([...s.collectedIds, id]) }));

    if (item.type === "archive_note" || item.type === "layer_hint" ||
        item.type === "voice" || item.type === "consequence" ||
        item.type === "synthesis_note") {
      mark(item.id);
      openDialogue(item.id);
    }

    if (item.type === "insight" && !state.collectedInsights.has(item.insightLayer!)) {
      mark(item.id);
      const layer = item.insightLayer!;
      openDialogue(item.id, () => {
        setUiState(s => {
          const ni = new Set(s.collectedInsights);
          ni.add(layer);
          return { ...s, collectedInsights: ni, doorOpen: ni.size === 3 };
        });
        if (layer === 2) showFlash("Дверь в Камеру Синтеза открылась");
      });
    }

    if (item.type === "final_door") {
      openDialogue("final_door", () => onFinish());
    }
  }, [advanceDialogue, getNearbyItem, openDialogue, onFinish, showFlash]);

  // Keep callbacks in refs for RAF loop
  const handleInteractRef = useRef(handleInteract);
  const switchLayerRef = useRef(switchLayer);
  useEffect(() => { handleInteractRef.current = handleInteract; }, [handleInteract]);
  useEffect(() => { switchLayerRef.current = switchLayer; }, [switchLayer]);

  // ── keyboard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      const k = e.key;
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d","e","E","Tab"].includes(k)) {
        e.preventDefault();
      }
      if (k === "e" || k === "E") { setInputMode("kb"); handleInteractRef.current(); return; }
      if (k === "Tab") { setInputMode("kb"); switchLayerRef.current(1); return; }
      keysRef.current.add(k);
      setInputMode("kb");
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key);
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, []);

  // ── canvas draw ───────────────────────────────────────────────────────────
  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number, state: GameState) => {
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    const lc = LAYER_COLORS[state.activeLayer];

    // Camera
    const rawCX = playerRef.current.worldX - cw / 2;
    const rawCY = playerRef.current.worldY - ch / 2;
    const camX = cw >= MAP_PX_W ? (MAP_PX_W - cw) / 2 : clamp(rawCX, 0, MAP_PX_W - cw);
    const camY = ch >= MAP_PX_H ? (MAP_PX_H - ch) / 2 : clamp(rawCY, 0, MAP_PX_H - ch);

    // Clear
    ctx.fillStyle = "#07070f";
    ctx.fillRect(0, 0, cw, ch);

    // Tiles
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const tile = getTile(tx, ty, state.doorOpen);
        const sx = tx * TILE_SIZE - camX;
        const sy = ty * TILE_SIZE - camY;
        if (sx + TILE_SIZE < 0 || sx > cw || sy + TILE_SIZE < 0 || sy > ch) continue;

        if (tile === 0) {
          ctx.fillStyle = "#0a0a16";
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = "rgba(50,50,90,0.08)";
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        } else if (tile === 1) {
          ctx.fillStyle = lc.floor;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = "rgba(28,28,56,0.55)";
          ctx.lineWidth = 0.5;
          ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        } else if (tile === 2) {
          // Locked door
          ctx.fillStyle = "#120808";
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          const p = 0.5 + 0.5 * Math.sin(t * 0.003);
          ctx.fillStyle = `rgba(160,30,30,${0.25 + p * 0.3})`;
          ctx.fillRect(sx + 6, sy + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.save();
          ctx.shadowColor = "#c03030";
          ctx.shadowBlur = 6;
          ctx.fillStyle = `rgba(200,50,50,${0.6 + p * 0.2})`;
          ctx.font = "12px monospace";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("⊗", sx + TILE_SIZE / 2, sy + TILE_SIZE / 2);
          ctx.restore();
        }
      }
    }

    // Layer tint overlay
    ctx.fillStyle = lc.tint;
    ctx.fillRect(0, 0, cw, ch);

    // Chamber decorations
    ctx.save();
    ctx.font = "11px 'Courier New', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const d of CHAMBER_DECOR) {
      if (d.layer !== "all" && d.layer !== state.activeLayer) continue;
      const sx = d.tx * TILE_SIZE - camX + TILE_SIZE / 2;
      const sy = d.ty * TILE_SIZE - camY + TILE_SIZE / 2;
      ctx.fillStyle = lc.wallNote;
      ctx.fillText(d.sym, sx, sy);
    }
    ctx.restore();

    // Room labels
    ctx.save();
    ctx.font = "8px 'Courier New', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(50,50,90,0.22)";
    for (const lb of ROOM_LABELS) {
      const sx = lb.tx * TILE_SIZE - camX + TILE_SIZE / 2;
      const sy = lb.ty * TILE_SIZE - camY + TILE_SIZE / 2;
      ctx.fillText(lb.text, sx, sy);
    }
    ctx.restore();

    // Items
    for (const item of ITEMS) {
      if (!isVisible(item, state)) continue;
      const sx = item.tx * TILE_SIZE - camX + TILE_SIZE / 2;
      const sy = item.ty * TILE_SIZE - camY + TILE_SIZE / 2;
      if (sx < -40 || sx > cw + 40 || sy < -40 || sy > ch + 40) continue;
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.0018 + item.tx * 0.8 + item.ty * 0.5);
      const collected = state.collectedIds.has(item.id);
      const insightDone = item.type === "insight" && state.collectedInsights.has(item.insightLayer!);

      ctx.save();

      if (item.type === "archive_note" || item.type === "layer_hint") {
        if (collected) { ctx.globalAlpha = 0.25; }
        const col = item.type === "layer_hint" ? LAYER_COLORS[0].accent : "#c09028";
        ctx.shadowColor = col;
        ctx.shadowBlur = 10 + pulse * 8;
        ctx.fillStyle = col;
        ctx.font = "13px monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("✉", sx, sy);
      }

      if ((item.type === "voice" || item.type === "consequence") && !collected) {
        const col = item.type === "voice" ? LAYER_COLORS[1].accent : LAYER_COLORS[2].accent;
        ctx.globalAlpha = 0.4 + pulse * 0.4;
        ctx.shadowColor = col;
        ctx.shadowBlur = 12 + pulse * 10;
        ctx.fillStyle = col;
        ctx.font = "16px monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(item.type === "voice" ? "◉" : "∿", sx, sy);
      }

      if (item.type === "insight" && !insightDone) {
        const col = LAYER_COLORS[item.insightLayer!].accent;
        const spin = t * 0.0008;
        ctx.translate(sx, sy);
        ctx.rotate(spin);
        ctx.shadowColor = col;
        ctx.shadowBlur = 18 + pulse * 16;
        ctx.fillStyle = col;
        ctx.font = "18px monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("◈", 0, 0);
      }

      if (item.type === "synthesis_note" && !collected) {
        ctx.shadowColor = "#d0c080";
        ctx.shadowBlur = 16 + pulse * 12;
        ctx.fillStyle = `rgba(210,190,100,${0.7 + pulse * 0.2})`;
        ctx.font = "14px monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("✦", sx, sy);
      }

      if (item.type === "final_door") {
        ctx.shadowColor = "#e8e0c0";
        ctx.shadowBlur = 20 + pulse * 18;
        ctx.fillStyle = `rgba(230,220,180,${0.75 + pulse * 0.2})`;
        ctx.font = "22px monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("◈", sx, sy);
      }

      ctx.restore();
    }

    // Player
    const px = playerRef.current.worldX - camX;
    const py = playerRef.current.worldY - camY;
    const breathe = 0.5 + 0.5 * Math.sin(t * 0.0012);
    ctx.save();
    ctx.shadowColor = "#d0d0f8";
    ctx.shadowBlur = 12 + breathe * 8;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(225,225,250,0.95)";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#9898c8";
    ctx.fill();
    ctx.restore();

    // Vignette
    const vig = ctx.createRadialGradient(cw / 2, ch / 2, cw * 0.25, cw / 2, ch / 2, cw * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.62)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, ch);
  }, []);

  // ── RAF / game loop ───────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let hintFrame = 0;

    const loop = (t: number) => {
      const state = stateRef.current;
      const ctx = canvas.getContext("2d")!;

      // Poll gamepad
      const gp = pollGamepad();

      // Detect input mode
      if (gp.connected && (gp.moveX !== 0 || gp.moveY !== 0 || gp.justAction || gp.justLayerNext || gp.justLayerPrev)) {
        if (inputModeRef.current !== "gp") setInputMode("gp");
      }

      // Gamepad: layer switch
      if (!state.activeDialogue) {
        if (gp.justLayerNext) switchLayerRef.current(1);
        if (gp.justLayerPrev) switchLayerRef.current(-1);
      }

      // Gamepad / keyboard: interact
      if (gp.justAction) handleInteractRef.current();

      // Movement
      if (!state.activeDialogue && !playerRef.current.moving) {
        const now = t;
        if (now - lastMoveRef.current >= MOVE_COOLDOWN) {
          const keys = keysRef.current;
          let dx = 0, dy = 0;

          if (gp.connected) {
            dx = gp.moveX; dy = gp.moveY;
          }
          if (dx === 0 && dy === 0) {
            if (keys.has("ArrowLeft") || keys.has("a"))  dx = -1;
            else if (keys.has("ArrowRight") || keys.has("d")) dx = 1;
            if (keys.has("ArrowUp") || keys.has("w"))   dy = -1;
            else if (keys.has("ArrowDown") || keys.has("s")) dy = 1;
          }

          if (dx !== 0 || dy !== 0) {
            const nx = playerRef.current.tx + Math.round(dx);
            const ny = playerRef.current.ty + Math.round(dy);
            if (!isWall(nx, ny, state.doorOpen)) {
              playerRef.current.tx = nx;
              playerRef.current.ty = ny;
              playerRef.current.targetX = tileCenter(nx);
              playerRef.current.targetY = tileCenter(ny);
              playerRef.current.moving = true;
              lastMoveRef.current = now;
            }
          }
        }
      }

      // Smooth player lerp
      if (playerRef.current.moving) {
        playerRef.current.worldX = lerp(playerRef.current.worldX, playerRef.current.targetX, 0.2);
        playerRef.current.worldY = lerp(playerRef.current.worldY, playerRef.current.targetY, 0.2);
        if (
          Math.abs(playerRef.current.worldX - playerRef.current.targetX) < 0.8 &&
          Math.abs(playerRef.current.worldY - playerRef.current.targetY) < 0.8
        ) {
          playerRef.current.worldX = playerRef.current.targetX;
          playerRef.current.worldY = playerRef.current.targetY;
          playerRef.current.moving = false;
        }
      }

      // Update nearby hint (every 6 frames)
      if (hintFrame++ % 6 === 0) {
        const nearby = getNearbyItem();
        setNearbyHint(nearby ? (ITEM_HINTS[nearby.id] ?? null) : null);
      }

      draw(ctx, t, state);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw, getNearbyItem]);

  // ── canvas resize ─────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = canvas.parentElement!.clientWidth;
      canvas.height = canvas.parentElement!.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: "#07070f", overflow: "hidden" }}>
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />

      <HUD state={uiState} nearbyHint={nearbyHint} inputMode={inputMode} flashMsg={flashMsg} />

      {uiState.activeDialogue && (
        <DialogBox
          dialogKey={uiState.activeDialogue.key}
          pageIndex={uiState.activeDialogue.pageIndex}
          inputMode={inputMode}
          onNext={advanceDialogue}
          onClose={closeDialogue}
        />
      )}

      <style>{`
        @keyframes dlgIn {
          from { opacity:0; transform:translateX(-50%) translateY(8px); }
          to   { opacity:1; transform:translateX(-50%) translateY(0); }
        }
        @keyframes hintIn { from { opacity:0; } to { opacity:1; } }
        @keyframes flashIn { from { opacity:0; transform:translateX(-50%) translateY(-4px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
      `}</style>
    </div>
  );
}
