import { BackgroundMusicEngine, type MusicTrackId } from "./tutorial-music";
import {
  TUTORIAL_SCENES,
  type TutorialLanguage,
  type TutorialScene,
} from "./tutorial-scenes";

export interface ExportProgress {
  phase: "preparing" | "recording" | "finalizing";
  sceneIndex: number;
  totalScenes: number;
  message: string;
  pct: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: TutorialScene,
  sceneIdx: number,
  totalScenes: number,
  lang: TutorialLanguage,
  sceneElapsedSec: number,
  sceneTotalSec: number
) {
  const fontStack =
    '"Plus Jakarta Sans", "Noto Sans Gujarati", "Public Sans", system-ui, sans-serif';
  const monoStack = '"JetBrains Mono", "Noto Sans Gujarati", monospace';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0b1b34");
  bg.addColorStop(0.55, "#183661");
  bg.addColorStop(1, "#1f4d91");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle floating animated glowing orbs
  const t = sceneElapsedSec;
  const orb1X = 200 + Math.sin(t * 0.6 + sceneIdx) * 40;
  const orb1Y = 170 + Math.cos(t * 0.45 + sceneIdx) * 28;
  const g1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, 260);
  g1.addColorStop(0, "rgba(56, 189, 248, 0.22)");
  g1.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const orb2X = 1040 + Math.cos(t * 0.5 + sceneIdx) * 45;
  const orb2Y = 470 + Math.sin(t * 0.55 + sceneIdx) * 32;
  const g2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, 290);
  g2.addColorStop(0, "rgba(16, 185, 129, 0.18)");
  g2.addColorStop(1, "rgba(16, 185, 129, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Top Header Bar
  ctx.fillStyle = "rgba(9, 22, 43, 0.92)";
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(0, 57, w, 1);

  const isGu = lang === "gu";
  const displaySection = isGu ? scene.sectionLabelGu : scene.sectionLabel;
  const displayBrand = isGu ? "લોન ડેસ્ક" : "Loan Desk";

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 21px ${fontStack}`;
  ctx.fillText(displayBrand, 44, 36);

  ctx.fillStyle = "#93c5fd";
  ctx.font = `500 15px ${fontStack}`;
  ctx.fillText(
    isGu
      ? `·  ${displaySection}  ·  સીન ${sceneIdx + 1} / ${totalScenes}`
      : `·  ${displaySection}  ·  Scene ${sceneIdx + 1} / ${totalScenes}`,
    isGu ? 168 : 158,
    35,
    w - 365
  );

  // Language pill on right
  drawRoundedRect(ctx, w - 186, 15, 142, 28, 6);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.fillStyle = "#dbeafe";
  ctx.font = `600 13px ${fontStack}`;
  ctx.textAlign = "center";
  ctx.fillText(
    isGu ? "ગુજરાતી ડેમો" : "English Demo",
    w - 115,
    34
  );
  ctx.textAlign = "left";

  // Smooth entrance progress (first 0.55s)
  const enter = Math.min(1, sceneElapsedSec / 0.55);
  const ease = 1 - Math.pow(1 - enter, 3);
  const slideY = (1 - ease) * 20;

  // Left Copy Column
  ctx.save();
  ctx.globalAlpha = ease;
  ctx.translate(0, slideY);

  const badge = lang === "gu" ? scene.badgeGu : scene.badgeEn;
  ctx.font = `700 12px ${fontStack}`;
  const badgeW = Math.min(540, ctx.measureText(badge).width + 26);
  drawRoundedRect(ctx, 56, 108, badgeW, 30, 6);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#dbeafe";
  ctx.fillText(badge, 69, 128);

  const title = lang === "gu" ? scene.titleGu : scene.titleEn;
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 34px ${fontStack}`;
  const titleLines = wrapText(ctx, title, 560).slice(0, 3);
  let y = 186;
  for (const tl of titleLines) {
    ctx.fillText(tl, 56, y);
    y += 45;
  }

  const subtitle = lang === "gu" ? scene.subtitleGu : scene.subtitleEn;
  ctx.fillStyle = "rgba(219, 234, 254, 0.92)";
  ctx.font = `400 18px ${fontStack}`;
  const subLines = wrapText(ctx, subtitle, 550).slice(0, 3);
  y += 10;
  for (const sl of subLines) {
    ctx.fillText(sl, 56, y);
    y += 28;
  }

  const bullets = lang === "gu" ? scene.bulletsGu : scene.bulletsEn;
  y += 18;
  for (let i = 0; i < bullets.length; i++) {
    const bEnter = Math.max(0, Math.min(1, (sceneElapsedSec - 0.14 - i * 0.1) / 0.4));
    ctx.globalAlpha = ease * bEnter;
    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.arc(68, y - 5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#064e3b";
    ctx.font = `700 12px ${fontStack}`;
    ctx.fillText("✓", 64, y - 1);

    ctx.fillStyle = "#ffffff";
    ctx.font = `500 16px ${fontStack}`;
    const bLines = wrapText(ctx, bullets[i], 515).slice(0, 2);
    for (const bl of bLines) {
      ctx.fillText(bl, 88, y);
      y += 24;
    }
    y += 8;
  }
  ctx.restore();

  // Right Mockup App Window
  const cardEnter = Math.max(0, Math.min(1, (sceneElapsedSec - 0.08) / 0.6));
  const cardEase = 1 - Math.pow(1 - cardEnter, 3);
  const cardX = 665 + (1 - cardEase) * 32;
  const cardY = 122;
  const cardW = 555;
  const cardH = 420;

  ctx.save();
  ctx.globalAlpha = cardEase;
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = cardEase;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.clip();

  // Card header bar
  ctx.fillStyle = "#183661";
  ctx.fillRect(cardX, cardY, cardW, 50);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 16px ${fontStack}`;
  ctx.fillText(`${displayBrand}  ·  ${displaySection}`, cardX + 22, cardY + 31, cardW - 155);

  drawRoundedRect(ctx, cardX + cardW - 128, cardY + 13, 106, 24, 5);
  ctx.fillStyle =
    scene.visualKey === "pricing"
      ? "#10b981"
      : "rgba(255,255,255,0.16)";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 11px ${fontStack}`;
  ctx.textAlign = "center";
  ctx.fillText(
    scene.visualKey === "pricing"
      ? isGu
        ? "₹1,989 બચાવો"
        : "SAVE ₹1,989"
      : isGu
        ? "લાઇવ મોડ્યુલ"
        : "LIVE MODULE",
    cardX + cardW - 75,
    cardY + 29
  );
  ctx.textAlign = "left";

  // 2x2 Metrics Grid
  const metrics = (isGu ? scene.cardMetricsGu : scene.cardMetrics).slice(0, 4);
  const gap = 14;
  const mW = (cardW - 44 - gap) / 2;
  const mH = 74;
  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const mx = cardX + 22 + col * (mW + gap);
    const my = cardY + 72 + row * (mH + gap);

    drawRoundedRect(ctx, mx, my, mW, mH, 10);
    ctx.fillStyle = row === 0 && col === 0 ? "#eff6ff" : "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = `600 12px ${fontStack}`;
    ctx.fillText(m.label, mx + 14, my + 24, mW - 28);

    ctx.fillStyle =
      scene.visualKey === "pricing" && idx === 3 ? "#047857" : "#0f172a";
    ctx.font = `700 22px ${monoStack}`;
    ctx.fillText(m.value, mx + 14, my + 54, mW - 28);
  });

  // Rows list
  let ry = cardY + 266;
  const rows = (isGu ? scene.cardRowsGu : scene.cardRows).slice(0, 3);
  rows.forEach((rowText) => {
    drawRoundedRect(ctx, cardX + 22, ry, cardW - 44, 38, 8);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(cardX + 38, ry + 19, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.font = `600 13px ${fontStack}`;
    ctx.fillText(rowText, cardX + 52, ry + 24, cardW - 76);
    ry += 48;
  });

  ctx.restore();

  // Bottom Subtitle Bar
  ctx.fillStyle = "rgba(9, 22, 43, 0.96)";
  ctx.fillRect(0, h - 108, w, 108);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, h - 108, w, 1);

  const vo = lang === "gu" ? scene.voiceoverGu : scene.voiceoverEn;
  ctx.fillStyle = "#fef3c7";
  ctx.font = `500 17px ${fontStack}`;
  ctx.textAlign = "center";
  const subBarLines = wrapText(ctx, `“${vo}”`, w - 120).slice(0, 3);
  let sy = subBarLines.length === 3 ? h - 76 : subBarLines.length === 2 ? h - 64 : h - 50;
  for (const l of subBarLines) {
    ctx.fillText(l, w / 2, sy);
    sy += 24;
  }
  ctx.textAlign = "left";

  // Segmented Progress Bar along bottom edge
  const segGap = 4;
  const segAreaW = w - 80;
  const segW = (segAreaW - segGap * (totalScenes - 1)) / totalScenes;
  const scenePct = Math.max(0, Math.min(1, sceneElapsedSec / Math.max(0.1, sceneTotalSec)));
  for (let i = 0; i < totalScenes; i++) {
    const sx = 40 + i * (segW + segGap);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    drawRoundedRect(ctx, sx, h - 16, segW, 6, 3);
    ctx.fill();
    const fill = i < sceneIdx ? 1 : i === sceneIdx ? scenePct : 0;
    if (fill > 0) {
      ctx.fillStyle = "#34d399";
      drawRoundedRect(ctx, sx, h - 16, segW * fill, 6, 3);
      ctx.fill();
    }
  }
}

export async function exportTutorialVideo(params: {
  lang: TutorialLanguage;
  voiceName: string;
  voiceOn: boolean;
  musicTrack: MusicTrackId;
  musicVolume: number;
  fetchSceneBlob: (scene: TutorialScene) => Promise<Blob | null>;
  onProgress: (p: ExportProgress) => void;
  signal: AbortSignal;
}): Promise<void> {
  const {
    lang,
    voiceOn,
    musicTrack,
    musicVolume,
    fetchSceneBlob,
    onProgress,
    signal,
  } = params;

  if (typeof MediaRecorder === "undefined") {
    throw new Error(
      "Your browser does not support video export. Use Chrome or Edge, or use Record View."
    );
  }

  // Wait for Google Fonts (including Noto Sans Gujarati) before drawing on canvas
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1280;
  const height = 720;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize canvas renderer.");

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();
  const musicEngine = new BackgroundMusicEngine(audioCtx, dest);

  // Step 1: Prepare audio buffers for all scenes
  const sceneBuffers: Array<AudioBuffer | null> = [];
  for (let i = 0; i < TUTORIAL_SCENES.length; i++) {
    if (signal.aborted) {
      musicEngine.dispose(false);
      await audioCtx.close().catch(() => {});
      throw new Error("Export cancelled.");
    }
    const sc = TUTORIAL_SCENES[i];
    onProgress({
      phase: "preparing",
      sceneIndex: i,
      totalScenes: TUTORIAL_SCENES.length,
      message: voiceOn
        ? `Preparing ${lang === "gu" ? "Gujarati" : "English"} voice (${i + 1}/${TUTORIAL_SCENES.length}): ${sc.sectionLabel}`
        : `Preparing scene (${i + 1}/${TUTORIAL_SCENES.length}): ${sc.sectionLabel}`,
      pct: Math.round(((i + 1) / TUTORIAL_SCENES.length) * 35),
    });

    if (!voiceOn) {
      sceneBuffers.push(null);
      continue;
    }

    try {
      const blob = await fetchSceneBlob(sc);
      if (blob) {
        const arr = await blob.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(arr);
        sceneBuffers.push(decoded);
      } else {
        sceneBuffers.push(null);
      }
    } catch {
      sceneBuffers.push(null);
    }
  }

  // Step 2: Configure MediaRecorder combining canvas video + mixed audio
  const videoStream = canvas.captureStream(24);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const chosenMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

  const recorder = new MediaRecorder(
    combinedStream,
    chosenMime
      ? { mimeType: chosenMime, videoBitsPerSecond: 2_800_000 }
      : { videoBitsPerSecond: 2_800_000 }
  );

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: chosenMime || "video/webm" }));
    };
    recorder.onerror = () => reject(new Error("Video recording failed."));
  });

  if (audioCtx.state === "suspended") {
    await audioCtx.resume().catch(() => {});
  }

  recorder.start(250);
  musicEngine.start(musicTrack, musicVolume);
  if (voiceOn && musicTrack !== "off") {
    musicEngine.duck(true);
  }

  // Step 3: Render each scene in real-time synced to exact audio duration
  try {
    for (let i = 0; i < TUTORIAL_SCENES.length; i++) {
      if (signal.aborted) break;

      const scene = TUTORIAL_SCENES[i];
      const buffer = sceneBuffers[i];
      const durationSec = buffer
        ? Math.max(4, buffer.duration + 0.45)
        : Math.max(6, Math.min(10, scene.durationSec * 0.65));

      onProgress({
        phase: "recording",
        sceneIndex: i,
        totalScenes: TUTORIAL_SCENES.length,
        message: `Recording scene ${i + 1}/${TUTORIAL_SCENES.length}: ${scene.sectionLabel}`,
        pct: 35 + Math.round((i / TUTORIAL_SCENES.length) * 60),
      });

      let source: AudioBufferSourceNode | null = null;
      if (buffer) {
        source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(dest);
        source.start(audioCtx.currentTime + 0.08);
      }

      const startPerf = performance.now();
      await new Promise<void>((resolve) => {
        const frame = () => {
          if (signal.aborted) {
            resolve();
            return;
          }
          const elapsed = (performance.now() - startPerf) / 1000;
          renderSceneFrame(
            ctx,
            width,
            height,
            scene,
            i,
            TUTORIAL_SCENES.length,
            lang,
            Math.min(elapsed, durationSec),
            durationSec
          );
          if (elapsed >= durationSec) {
            resolve();
            return;
          }
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });

      if (source) {
        try {
          source.stop();
        } catch {
          // already finished
        }
      }
    }

    musicEngine.fadeOut();
    await new Promise((r) => setTimeout(r, 380));
  } finally {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    musicEngine.dispose(false);
  }

  if (signal.aborted) {
    await audioCtx.close().catch(() => {});
    throw new Error("Export cancelled.");
  }

  onProgress({
    phase: "finalizing",
    sceneIndex: TUTORIAL_SCENES.length - 1,
    totalScenes: TUTORIAL_SCENES.length,
    message: "Finalizing video download...",
    pct: 98,
  });

  const finalBlob = await stopPromise;
  await audioCtx.close().catch(() => {});

  const url = URL.createObjectURL(finalBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `LoanDesk-Tutorial-${lang === "gu" ? "Gujarati" : "English"}.webm`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  onProgress({
    phase: "finalizing",
    sceneIndex: TUTORIAL_SCENES.length - 1,
    totalScenes: TUTORIAL_SCENES.length,
    message: "Video downloaded!",
    pct: 100,
  });
}
