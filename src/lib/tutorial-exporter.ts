import { BackgroundMusicEngine, type MusicTrackId } from "./tutorial-music";
import {
  renderFullScreenTutorialFrame,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./tutorial-canvas-screens";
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

interface TimelineEntry {
  scene: TutorialScene;
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
}

const SCENE_GAP_SEC = 0.35;
const INTRO_PAD_SEC = 0.25;
const OUTRO_PAD_SEC = 0.65;
const EXPORT_FPS = 25;

async function decodeWithRetry(
  fetchSceneBlob: (scene: TutorialScene) => Promise<Blob | null>,
  audioCtx: AudioContext,
  scene: TutorialScene,
  signal: AbortSignal
): Promise<{ buffer: AudioBuffer | null; quotaHit: boolean }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal.aborted) return { buffer: null, quotaHit: false };
    try {
      const blob = await fetchSceneBlob(scene);
      if (!blob || blob.size === 0) return { buffer: null, quotaHit: false };
      const arr = await blob.arrayBuffer();
      // Clone slice because decodeAudioData can detach the original buffer in some browsers
      const buffer = await audioCtx.decodeAudioData(arr.slice(0));
      return { buffer, quotaHit: false };
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : "";
      if (status === 429 || msg.includes("quota exceeded")) {
        return { buffer: null, quotaHit: true };
      }
      if (attempt === 0 && !signal.aborted) {
        await new Promise((r) => window.setTimeout(r, 450));
      }
    }
  }
  return { buffer: null, quotaHit: false };
}

function buildMasterAudioBuffer(
  audioCtx: AudioContext,
  sceneBuffers: Array<AudioBuffer | null>,
  voiceOn: boolean
): {
  masterBuffer: AudioBuffer | null;
  timeline: TimelineEntry[];
  totalDurationSec: number;
} {
  const sampleRate = audioCtx.sampleRate;
  const timeline: TimelineEntry[] = [];
  let cursorSec = INTRO_PAD_SEC;

  // Compute exact deterministic scene start/end offsets first
  for (let i = 0; i < TUTORIAL_SCENES.length; i++) {
    const scene = TUTORIAL_SCENES[i];
    const buf = sceneBuffers[i];
    const contentSec =
      voiceOn && buf
        ? Math.max(3.5, buf.duration + SCENE_GAP_SEC)
        : Math.max(6, Math.min(9.5, scene.durationSec * 0.6));
    const startSec = i === 0 ? 0 : cursorSec;
    const endSec = cursorSec + contentSec;
    timeline.push({
      scene,
      index: i,
      startSec,
      endSec,
      durationSec: endSec - startSec,
    });
    cursorSec = endSec;
  }

  const totalDurationSec = cursorSec + OUTRO_PAD_SEC;
  if (!voiceOn) {
    return { masterBuffer: null, timeline, totalDurationSec };
  }

  const hasAnyAudio = sceneBuffers.some((b) => b !== null);
  if (!hasAnyAudio) {
    return { masterBuffer: null, timeline, totalDurationSec };
  }

  // Create one single contiguous stereo buffer so voiceover NEVER drifts across scenes
  const totalSamples = Math.ceil(totalDurationSec * sampleRate);
  const masterBuffer = audioCtx.createBuffer(2, totalSamples, sampleRate);
  const outL = masterBuffer.getChannelData(0);
  const outR = masterBuffer.getChannelData(1);

  for (let i = 0; i < timeline.length; i++) {
    const buf = sceneBuffers[i];
    if (!buf) continue;
    const audioStartSec = i === 0 ? INTRO_PAD_SEC : timeline[i].startSec;
    const startOffset = Math.floor(audioStartSec * sampleRate);
    const ch0 = buf.getChannelData(0);
    const ch1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : ch0;

    // Resample linearly only if decoded sampleRate differs from AudioContext sampleRate
    if (buf.sampleRate === sampleRate) {
      const count = Math.min(buf.length, totalSamples - startOffset);
      for (let s = 0; s < count; s++) {
        outL[startOffset + s] += ch0[s];
        outR[startOffset + s] += ch1[s];
      }
    } else {
      const ratio = buf.sampleRate / sampleRate;
      const outLen = Math.min(
        Math.floor(buf.length / ratio),
        totalSamples - startOffset
      );
      for (let s = 0; s < outLen; s++) {
        const srcPos = s * ratio;
        const idx0 = Math.floor(srcPos);
        const idx1 = Math.min(buf.length - 1, idx0 + 1);
        const frac = srcPos - idx0;
        outL[startOffset + s] += ch0[idx0] * (1 - frac) + ch0[idx1] * frac;
        outR[startOffset + s] += ch1[idx0] * (1 - frac) + ch1[idx1] * frac;
      }
    }
  }

  return { masterBuffer, timeline, totalDurationSec };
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
}): Promise<{ voiceClipsLoaded: number; totalScenes: number }> {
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

  // Ensure crisp English webfonts are loaded before rendering canvas frames
  if (document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.load('400 12px "Plus Jakarta Sans"'),
        document.fonts.load('600 12px "Plus Jakarta Sans"'),
        document.fonts.load('700 18px "Plus Jakarta Sans"'),
        document.fonts.load('700 16px "JetBrains Mono"'),
        document.fonts.ready,
      ]);
    } catch {
      // fallback to system sans cleanly
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Could not initialize canvas renderer.");

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") {
    await audioCtx.resume().catch(() => {});
  }
  const dest = audioCtx.createMediaStreamDestination();
  const musicEngine = new BackgroundMusicEngine(audioCtx, dest);

  // Step 1: Fetch & decode all scene voiceover buffers with retry
  const sceneBuffers: Array<AudioBuffer | null> = [];
  let voiceClipsLoaded = 0;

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
        : `Preparing full-screen scene (${i + 1}/${TUTORIAL_SCENES.length}): ${sc.sectionLabel}`,
      pct: Math.round(((i + 1) / TUTORIAL_SCENES.length) * 32),
    });

    if (!voiceOn) {
      sceneBuffers.push(null);
      continue;
    }

    const { buffer } = await decodeWithRetry(
      fetchSceneBlob,
      audioCtx,
      sc,
      signal
    );
    if (buffer) voiceClipsLoaded++;
    sceneBuffers.push(buffer);
  }

  // Step 2: Concatenate all voice clips into ONE contiguous master timeline buffer
  const { masterBuffer, timeline, totalDurationSec } = buildMasterAudioBuffer(
    audioCtx,
    sceneBuffers,
    voiceOn
  );

  // Paint scene 0 BEFORE starting captureStream/MediaRecorder so frame 0 is never black
  renderFullScreenTutorialFrame(
    ctx,
    timeline[0].scene,
    0,
    timeline.length,
    lang,
    0,
    timeline[0].durationSec
  );

  // Prefer manual requestFrame() pacing when available for rock-solid A/V sync
  const rawTrack = canvas.captureStream(0).getVideoTracks()[0];
  const supportsManualFrame =
    rawTrack &&
    typeof (rawTrack as CanvasCaptureMediaStreamTrack).requestFrame === "function";

  const videoStream = supportsManualFrame
    ? rawTrack.enabled
      ? new MediaStream([rawTrack])
      : canvas.captureStream(EXPORT_FPS)
    : canvas.captureStream(EXPORT_FPS);

  const videoTrack = videoStream.getVideoTracks()[0] as
    | CanvasCaptureMediaStreamTrack
    | undefined;

  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  // VP8 encodes smoothly in real time with far fewer dropped frames than VP9 on JS canvas
  const mimeCandidates = [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm",
  ];
  const chosenMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

  const recorder = new MediaRecorder(
    combinedStream,
    chosenMime
      ? {
          mimeType: chosenMime,
          videoBitsPerSecond: 3_500_000,
          audioBitsPerSecond: 128_000,
        }
      : { videoBitsPerSecond: 3_500_000, audioBitsPerSecond: 128_000 }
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

  // Start recorder and immediately emit initial keyframe
  recorder.start(200);
  if (supportsManualFrame && videoTrack?.requestFrame) {
    videoTrack.requestFrame();
  }

  // Wait one brief tick so MediaRecorder pipeline is armed before audio starts
  await new Promise((r) => window.setTimeout(r, 80));

  // SINGLE MASTER CLOCK: AudioContext.currentTime drives BOTH audio and video frames!
  const masterStartAudioTime = audioCtx.currentTime + 0.05;

  let voiceSource: AudioBufferSourceNode | null = null;
  if (masterBuffer) {
    voiceSource = audioCtx.createBufferSource();
    voiceSource.buffer = masterBuffer;
    const voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1.0;
    voiceSource.connect(voiceGain);
    voiceGain.connect(dest);
    voiceSource.start(masterStartAudioTime);
  }

  musicEngine.start(musicTrack, musicVolume);
  if (voiceOn && masterBuffer && musicTrack !== "off") {
    musicEngine.duck(true);
  }

  let activeIdx = 0;
  let fadeTriggered = false;

  const findEntryAt = (elapsedSec: number): TimelineEntry => {
    for (let i = 0; i < timeline.length; i++) {
      if (elapsedSec < timeline[i].endSec) return timeline[i];
    }
    return timeline[timeline.length - 1];
  };

  onProgress({
    phase: "recording",
    sceneIndex: 0,
    totalScenes: timeline.length,
    message: `Recording scene 1/${timeline.length}: ${timeline[0].scene.sectionLabel}`,
    pct: 33,
  });

  // Step 3: Interval-paced master render loop locked strictly to audioCtx.currentTime
  try {
    await new Promise<void>((resolve) => {
      const frameMs = Math.round(1000 / EXPORT_FPS);
      const timer = window.setInterval(() => {
        if (signal.aborted) {
          window.clearInterval(timer);
          resolve();
          return;
        }

        const elapsedSec = Math.max(
          0,
          audioCtx.currentTime - masterStartAudioTime
        );
        const entry = findEntryAt(elapsedSec);
        const sceneElapsedSec = Math.max(0, elapsedSec - entry.startSec);

        renderFullScreenTutorialFrame(
          ctx,
          entry.scene,
          entry.index,
          timeline.length,
          lang,
          Math.min(sceneElapsedSec, entry.durationSec),
          entry.durationSec
        );

        if (supportsManualFrame && videoTrack?.requestFrame) {
          try {
            videoTrack.requestFrame();
          } catch {
            // ignore transient frame error
          }
        }

        if (entry.index !== activeIdx) {
          activeIdx = entry.index;
          onProgress({
            phase: "recording",
            sceneIndex: activeIdx,
            totalScenes: timeline.length,
            message: `Recording scene ${activeIdx + 1}/${timeline.length}: ${entry.scene.sectionLabel}`,
            pct: Math.min(
              96,
              33 + Math.round((elapsedSec / Math.max(1, totalDurationSec)) * 63)
            ),
          });
        } else {
          // Smooth continuous progress update
          const pct = Math.min(
            96,
            33 + Math.round((elapsedSec / Math.max(1, totalDurationSec)) * 63)
          );
          if (Math.floor(elapsedSec * 2) !== Math.floor((elapsedSec - frameMs / 1000) * 2)) {
            onProgress({
              phase: "recording",
              sceneIndex: activeIdx,
              totalScenes: timeline.length,
              message: `Recording scene ${activeIdx + 1}/${timeline.length}: ${entry.scene.sectionLabel}`,
              pct,
            });
          }
        }

        if (!fadeTriggered && elapsedSec >= totalDurationSec - 0.55) {
          fadeTriggered = true;
          musicEngine.fadeOut();
        }

        if (elapsedSec >= totalDurationSec) {
          window.clearInterval(timer);
          resolve();
        }
      }, frameMs);
    });
  } finally {
    if (voiceSource) {
      try {
        voiceSource.stop();
      } catch {
        // already finished naturally
      }
    }
    musicEngine.fadeOut();
    await new Promise((r) => window.setTimeout(r, 220));
    if (recorder.state === "recording") {
      try {
        recorder.requestData();
      } catch {
        // ignore
      }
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
    sceneIndex: timeline.length - 1,
    totalScenes: timeline.length,
    message: "Finalizing HD video download...",
    pct: 98,
  });

  const finalBlob = await stopPromise;
  await audioCtx.close().catch(() => {});

  if (finalBlob.size === 0) {
    throw new Error("Recorded video was empty. Please try again in Chrome or Edge.");
  }

  const url = URL.createObjectURL(finalBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `LoanDesk-Tutorial-${lang === "gu" ? "Gujarati" : "English"}-HD.webm`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 6000);

  onProgress({
    phase: "finalizing",
    sceneIndex: timeline.length - 1,
    totalScenes: timeline.length,
    message: "Video downloaded successfully!",
    pct: 100,
  });

  return { voiceClipsLoaded, totalScenes: timeline.length };
}
