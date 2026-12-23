import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Download,
  FileText,
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  exportTutorialVideo,
  type ExportProgress,
} from "../../lib/tutorial-exporter";
import {
  renderFullScreenTutorialFrame,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../../lib/tutorial-canvas-screens";
import {
  BackgroundMusicEngine,
  MUSIC_TRACKS,
  type MusicTrackId,
} from "../../lib/tutorial-music";
import {
  formatFullScript,
  REEL_HOOK_SCRIPTS,
  TUTORIAL_SCENES,
  type TutorialLanguage,
  type TutorialScene,
} from "../../lib/tutorial-scenes";

export function TutorialStudioScreen() {
  const [lang, setLang] = useState<TutorialLanguage>("en");
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceName, setVoiceName] = useState<
    "Kore" | "Puck" | "Charon" | "Fenrir"
  >("Puck");
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>("uplift");
  const [musicVolume, setMusicVolume] = useState(0.16);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const [audioProgressPct, setAudioProgressPct] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [cinemaFullscreen, setCinemaFullscreen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<
    "storyboard" | "reel" | "guide"
  >("storyboard");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState("");
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<BackgroundMusicEngine | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioUrlCacheRef = useRef<Map<string, string>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const scene = TUTORIAL_SCENES[sceneIndex];
  const sceneDurationMs = Math.round((scene.durationSec * 1000) / speed);

  const totalSec = useMemo(
    () => TUTORIAL_SCENES.reduce((sum, s) => sum + s.durationSec, 0),
    []
  );

  // Live WYSIWYG 1280x720 full-screen dashboard preview loop (identical to downloaded video)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    const idleStart = performance.now();

    const draw = () => {
      if (cancelled) return;
      let sec = 0;
      let total = scene.durationSec;
      const audioEl = audioRef.current;

      if (audioActive && audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        sec = audioEl.currentTime;
        total = audioEl.duration;
      } else if (isPlaying) {
        sec = elapsedMs / 1000;
        total = sceneDurationMs / 1000;
      } else {
        // Gentle looping spotlight sweep while paused so the screen feels alive
        sec = ((performance.now() - idleStart) / 1000) % 10;
        total = Math.max(1, scene.durationSec);
      }

      renderFullScreenTutorialFrame(
        ctx,
        scene,
        sceneIndex,
        TUTORIAL_SCENES.length,
        lang,
        sec,
        total
      );

      rafId = window.requestAnimationFrame(draw);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) rafId = window.requestAnimationFrame(draw);
      });
    } else {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [scene, sceneIndex, lang, isPlaying, audioActive, elapsedMs, sceneDurationMs]);

  const stopAudio = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setAudioLoading(false);
    setAudioActive(false);
    musicRef.current?.duck(false);
  }, []);

  const fetchSceneAudioBlob = useCallback(
    async (
      target: TutorialScene,
      targetLang: TutorialLanguage,
      targetVoice: string,
      signal?: AbortSignal
    ): Promise<Blob> => {
      const cacheKey = `${targetLang}:${targetVoice}:${target.id}`;
      const cached = audioBlobCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const text = targetLang === "gu" ? target.voiceoverGu : target.voiceoverEn;
      const resp = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang: targetLang, voice: targetVoice }),
        signal,
      });

      if (!resp.ok) {
        let msg = "Could not load studio voiceover audio.";
        try {
          const data = (await resp.json()) as { error?: string };
          if (data?.error) msg = data.error;
        } catch {
          // keep default message
        }
        const err = new Error(msg) as Error & { status?: number };
        err.status = resp.status;
        throw err;
      }

      const blob = await resp.blob();
      audioBlobCacheRef.current.set(cacheKey, blob);
      return blob;
    },
    []
  );

  const fetchSceneAudioUrl = useCallback(
    async (
      target: TutorialScene,
      targetLang: TutorialLanguage,
      targetVoice: string,
      signal?: AbortSignal
    ): Promise<string> => {
      const cacheKey = `${targetLang}:${targetVoice}:${target.id}`;
      const cachedUrl = audioUrlCacheRef.current.get(cacheKey);
      if (cachedUrl) return cachedUrl;
      const blob = await fetchSceneAudioBlob(target, targetLang, targetVoice, signal);
      const url = URL.createObjectURL(blob);
      audioUrlCacheRef.current.set(cacheKey, url);
      return url;
    },
    [fetchSceneAudioBlob]
  );

  // Clean up music, audio, export, and object URLs on unmount
  useEffect(() => {
    const urlCache = audioUrlCacheRef.current;
    return () => {
      stopAudio();
      exportAbortRef.current?.abort();
      musicRef.current?.dispose();
      musicRef.current = null;
      urlCache.forEach((url) => URL.revokeObjectURL(url));
      urlCache.clear();
    };
  }, [stopAudio]);

  // Background music lifecycle synced with isPlaying + selected track
  useEffect(() => {
    if (!musicRef.current) {
      musicRef.current = new BackgroundMusicEngine();
    }
    if (isPlaying && !exportProgress && musicTrack !== "off") {
      musicRef.current.start(musicTrack, musicVolume);
    } else {
      musicRef.current.fadeOut();
    }
  }, [isPlaying, musicTrack, exportProgress, musicVolume]);

  useEffect(() => {
    musicRef.current?.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    musicRef.current?.duck(audioActive);
  }, [audioActive]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Play studio Gujarati/English voiceover via /api/tts when playing
  useEffect(() => {
    stopAudio();
    if (!isPlaying || !voiceOn || exportProgress) {
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setAudioLoading(true);
    setVoiceNotice("");
    setAudioProgressPct(0);

    const speedRefValue = speed;
    fetchSceneAudioUrl(scene, lang, voiceName, controller.signal)
      .then((url) => {
        if (controller.signal.aborted) return;

        const audio = new Audio(url);
        audio.playbackRate = speedRefValue;
        audioRef.current = audio;

        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration)) {
            setAudioProgressPct(
              Math.min(100, (audio.currentTime / audio.duration) * 100)
            );
          }
        };

        audio.onended = () => {
          setAudioActive(false);
          setAudioProgressPct(100);
          if (sceneIndex < TUTORIAL_SCENES.length - 1) {
            setSceneIndex((idx) => idx + 1);
            setElapsedMs(0);
            setAudioProgressPct(0);
          } else {
            setIsPlaying(false);
          }
        };

        audio.onerror = () => {
          setAudioActive(false);
          setAudioLoading(false);
          setVoiceNotice(
            "Audio playback failed on this scene. Continuing silently."
          );
        };

        setAudioLoading(false);
        setAudioActive(true);
        audio.play().catch(() => {
          setAudioActive(false);
          setVoiceNotice(
            "Browser blocked autoplay—click Play Demo again to hear the voiceover."
          );
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setAudioLoading(false);
        setAudioActive(false);
        setVoiceNotice(
          err instanceof Error
            ? `${err.message} Playing visually in the meantime.`
            : "Could not load voiceover audio. Playing visually in the meantime."
        );
      });

    return () => {
      controller.abort();
    };
    // Note: intentionally exclude `speed` so changing playback speed does not re-fetch TTS
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isPlaying,
    voiceOn,
    exportProgress,
    scene,
    lang,
    voiceName,
    sceneIndex,
    fetchSceneAudioUrl,
    stopAudio,
  ]);

  // Fallback silent timer when muted or when studio audio isn't driving progression
  useEffect(() => {
    if (!isPlaying || audioActive || audioLoading || exportProgress) return;
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + tickMs;
        if (next >= sceneDurationMs) {
          if (sceneIndex < TUTORIAL_SCENES.length - 1) {
            setSceneIndex((idx) => idx + 1);
            setAudioProgressPct(0);
            return 0;
          }
          setIsPlaying(false);
          return sceneDurationMs;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, audioActive, audioLoading, exportProgress, sceneDurationMs, sceneIndex]);

  useEffect(() => {
    const onFs = () => setCinemaFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const goToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(TUTORIAL_SCENES.length - 1, idx));
    setSceneIndex(clamped);
    setElapsedMs(0);
    setAudioProgressPct(0);
  };

  const togglePlay = () => {
    if (
      !isPlaying &&
      sceneIndex === TUTORIAL_SCENES.length - 1 &&
      (elapsedMs >= sceneDurationMs || audioProgressPct >= 100)
    ) {
      setSceneIndex(0);
      setElapsedMs(0);
      setAudioProgressPct(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setSceneIndex(0);
    setElapsedMs(0);
    setAudioProgressPct(0);
    setIsPlaying(true);
  };

  const handleDownloadSceneWav = async () => {
    try {
      setVoiceNotice("");
      setAudioLoading(true);
      const url = await fetchSceneAudioUrl(scene, lang, voiceName);
      const link = document.createElement("a");
      link.href = url;
      link.download = `loandesk-scene-${scene.order}-${scene.id}-${lang}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setVoiceNotice(
        err instanceof Error ? err.message : "Could not download audio file."
      );
    } finally {
      setAudioLoading(false);
    }
  };

  const handleDownloadVideo = async () => {
    setIsPlaying(false);
    stopAudio();
    musicRef.current?.fadeOut();
    setVoiceNotice("");

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await exportTutorialVideo({
        lang,
        voiceName,
        voiceOn,
        musicTrack,
        musicVolume,
        fetchSceneBlob: (sc) =>
          fetchSceneAudioBlob(sc, lang, voiceName, controller.signal),
        onProgress: (p) => setExportProgress(p),
        signal: controller.signal,
      });
      if (voiceOn && result.voiceClipsLoaded < result.totalScenes) {
        setVoiceNotice(
          `Video downloaded (${result.voiceClipsLoaded}/${result.totalScenes} voice clips loaded). Retry download if any scene was silent.`
        );
      }
      window.setTimeout(() => setExportProgress(null), 2600);
    } catch (err) {
      setExportProgress(null);
      if (!controller.signal.aborted) {
        setVoiceNotice(
          err instanceof Error
            ? err.message
            : "Video export failed. Try Chrome/Edge or Record View."
        );
      }
    } finally {
      exportAbortRef.current = null;
    }
  };

  const handleDownloadScript = () => {
    const blob = new Blob([formatFullScript(lang)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LoanDesk-Tutorial-Script-${lang === "gu" ? "Gujarati" : "English"}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleCinemaFullscreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
      setCinemaFullscreen(false);
      return;
    }
    if (!stageRef.current) return;
    try {
      await stageRef.current.requestFullscreen();
      setCinemaFullscreen(true);
    } catch {
      setCinemaFullscreen((prev) => !prev);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedId(key);
        window.setTimeout(() => setCopiedId(null), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const sceneProgressPct = audioActive
    ? audioProgressPct
    : Math.min(100, (elapsedMs / sceneDurationMs) * 100);
  const completedSecBefore = TUTORIAL_SCENES.slice(0, sceneIndex).reduce(
    (s, item) => s + item.durationSec,
    0
  );
  const currentOverallSec = Math.min(
    totalSec,
    completedSecBefore + (sceneProgressPct / 100) * scene.durationSec
  );

  const fmtClock = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Film className="w-6 h-6 text-[#20519a]" />
            Demo &amp; Tutorial Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Full-screen <strong>13-scene</strong> walkthrough of the real Loan
            Desk dashboard with English on-screen UI,{" "}
            <strong>English or Gujarati voiceover</strong>, background music,
            and synced <strong>HD Video Download</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => {
                setLang("en");
                setVoiceNotice("");
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === "en"
                  ? "bg-[#183661] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English Voice
            </button>
            <button
              type="button"
              onClick={() => {
                setLang("gu");
                setVoiceNotice("");
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === "gu"
                  ? "bg-[#183661] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Gujarati Voice
            </button>
          </div>

          <button
            type="button"
            disabled={Boolean(exportProgress)}
            onClick={handleDownloadVideo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer whitespace-nowrap"
          >
            {exportProgress ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download Video (.webm)
          </button>

          <button
            type="button"
            onClick={handleDownloadScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Script (.txt)
          </button>
        </div>
      </div>

      {/* Video Export Progress Banner */}
      {exportProgress && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-900">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>{exportProgress.message}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-emerald-800">
                {exportProgress.pct}%
              </span>
              {exportProgress.pct < 100 && (
                <button
                  type="button"
                  onClick={() => exportAbortRef.current?.abort()}
                  className="rounded border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          <div className="h-2 rounded-full bg-emerald-200/70 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${exportProgress.pct}%` }}
            />
          </div>
          <p className="text-[11px] text-emerald-800">
            Keep this tab visible while recording completes. Your HD{" "}
            <strong>1280×720 .webm</strong> video (synced master audio track
            with {lang === "gu" ? "Gujarati" : "English"} voiceover and full
            English website screens) will download automatically.
          </p>
        </div>
      )}

      {voiceNotice && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 flex items-start justify-between gap-2">
          <span>{voiceNotice}</span>
          <button
            type="button"
            onClick={() => setVoiceNotice("")}
            className="text-amber-700 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cinema Presentation Player (Exact 1280x720 WYSIWYG Canvas) */}
      <div
        ref={stageRef}
        className={`rounded-2xl overflow-hidden shadow-xl border border-slate-800 bg-[#09162b] flex flex-col ${
          cinemaFullscreen ? "fixed inset-0 z-50 rounded-none border-0" : ""
        }`}
      >
        {/* Top Stage Control Strip */}
        <div className="px-5 py-2.5 bg-[#09162b] border-b border-white/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-white tracking-tight">
              Loan Desk Tutorial Player
            </span>
            <span className="text-blue-200/50">·</span>
            <span className="text-emerald-300 font-semibold truncate">
              {scene.sectionLabel}
            </span>
            <span className="text-blue-200/50 hidden sm:inline">·</span>
            <span className="text-blue-200/90 hidden sm:inline font-mono text-[11px]">
              Scene {scene.order}/{TUTORIAL_SCENES.length} · {scene.timestamp}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isPlaying && (
              <div className="hidden sm:flex items-end gap-0.5 h-3.5" aria-hidden>
                <span className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq" />
                <span
                  className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq"
                  style={{ animationDelay: "0.18s" }}
                />
                <span
                  className="w-0.5 h-full bg-emerald-400 rounded ld-anim-eq"
                  style={{ animationDelay: "0.34s" }}
                />
              </div>
            )}
            <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-blue-100 whitespace-nowrap">
              {lang === "gu" ? "English UI · Gujarati Voice" : "English UI · English Voice"}
            </span>
            <button
              type="button"
              onClick={toggleCinemaFullscreen}
              className="inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
              title="Full-screen recording mode"
            >
              {cinemaFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Exit
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Record View
                </>
              )}
            </button>
          </div>
        </div>

        {/* Exact 16:9 Full-Screen Website Canvas Stage */}
        <div
          className={`relative bg-[#071222] flex items-center justify-center ${
            cinemaFullscreen ? "flex-1 min-h-0 p-2" : "w-full"
          }`}
        >
          <canvas
            ref={previewCanvasRef}
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            className={`block bg-[#f3f6fb] ${
              cinemaFullscreen
                ? "max-w-full max-h-full aspect-video"
                : "w-full h-auto aspect-video"
            }`}
          />
        </div>

        {/* Segmented Timeline Progress Bar */}
        <div className="bg-[#09162b] px-5 pt-2">
          <div className="flex gap-1 h-1.5">
            {TUTORIAL_SCENES.map((s, idx) => {
              const fill =
                idx < sceneIndex ? 100 : idx === sceneIndex ? sceneProgressPct : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToScene(idx)}
                  title={`${s.order}. ${s.sectionLabel}`}
                  className="flex-1 bg-white/15 rounded-full overflow-hidden cursor-pointer hover:bg-white/25"
                >
                  <div
                    className="h-full bg-emerald-400 transition-[width] duration-100"
                    style={{ width: `${fill}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback + Voice + Background Music Controls */}
        <div className="bg-[#09162b] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={Boolean(exportProgress)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play Demo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => goToScene(sceneIndex - 1)}
              disabled={sceneIndex === 0}
              className="rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 p-1.5 cursor-pointer"
              aria-label="Previous scene"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goToScene(sceneIndex + 1)}
              disabled={sceneIndex === TUTORIAL_SCENES.length - 1}
              className="rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 p-1.5 cursor-pointer"
              aria-label="Next scene"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 cursor-pointer"
              aria-label="Restart demo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span className="ml-1 font-mono text-xs text-blue-100 tabular-nums">
              {fmtClock(currentOverallSec)} / {fmtClock(totalSec)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {audioLoading && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200 px-2 py-1 rounded bg-white/10">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {lang === "gu" ? "Loading Gujarati voice..." : "Loading voice..."}
              </span>
            )}

            {/* Background Music Selector + Volume */}
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2 py-1">
              <Music className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <select
                value={musicTrack}
                onChange={(e) => setMusicTrack(e.target.value as MusicTrackId)}
                aria-label="Background music track"
                className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
              >
                {MUSIC_TRACKS.map((t) => (
                  <option key={t.id} value={t.id} className="text-slate-900">
                    {t.label}
                  </option>
                ))}
              </select>
              {musicTrack !== "off" && (
                <input
                  type="range"
                  min={0.04}
                  max={0.35}
                  step={0.01}
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  aria-label="Background music volume"
                  className="w-14 accent-emerald-400 cursor-pointer"
                />
              )}
            </div>

            {/* Voiceover Toggle */}
            <button
              type="button"
              onClick={() => {
                if (voiceOn) stopAudio();
                setVoiceOn((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              {voiceOn ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                  Voice
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                  Muted
                </>
              )}
            </button>

            <select
              value={voiceName}
              onChange={(e) => {
                setVoiceNotice("");
                setVoiceName(
                  e.target.value as "Kore" | "Puck" | "Charon" | "Fenrir"
                );
              }}
              aria-label="Narrator voice"
              className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-xs text-white cursor-pointer"
            >
              <option value="Puck" className="text-slate-900">
                Male (Puck)
              </option>
              <option value="Charon" className="text-slate-900">
                Deep Male (Charon)
              </option>
              <option value="Fenrir" className="text-slate-900">
                Strong Male (Fenrir)
              </option>
              <option value="Kore" className="text-slate-900">
                Female (Kore)
              </option>
            </select>

            <button
              type="button"
              onClick={handleDownloadSceneWav}
              disabled={audioLoading}
              title="Download current scene narration (.wav)"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">.wav</span>
            </button>

            <select
              value={speed}
              onChange={(e) =>
                setSpeed(Number(e.target.value) as 0.75 | 1 | 1.25)
              }
              aria-label="Playback speed"
              className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-xs font-mono text-white cursor-pointer"
            >
              <option value={0.75} className="text-slate-900">
                0.75×
              </option>
              <option value={1} className="text-slate-900">
                1.0×
              </option>
              <option value={1.25} className="text-slate-900">
                1.25×
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Spoken Script Strip for Current Scene */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="text-xs font-bold text-slate-900">
            Scene {scene.order}: {scene.sectionLabel} — Spoken Voiceover (
            {lang === "gu" ? "Gujarati Audio" : "English Audio"})
          </div>
          <span className="text-[11px] text-slate-500">
            Screen displays English dashboard UI · Voiceover speaks{" "}
            {lang === "gu" ? "Gujarati" : "English"}
          </span>
        </div>
        <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
          “{lang === "gu" ? scene.voiceoverGu : scene.voiceoverEn}”
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
        {(
          [
            {
              id: "storyboard",
              label: `All ${TUTORIAL_SCENES.length} App Sections & Script`,
            },
            { id: "reel", label: "45s WhatsApp / Reel Script" },
            { id: "guide", label: "Download & MP4 Tips" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              activeSubTab === tab.id
                ? "bg-[#183661] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: All 13 App Sections Storyboard */}
      {activeSubTab === "storyboard" && (
        <div className="space-y-3">
          {TUTORIAL_SCENES.map((item, idx) => {
            const isCurrent = idx === sceneIndex;
            return (
              <div
                key={item.id}
                className={`rounded-xl border bg-white p-4 transition-colors ${
                  isCurrent
                    ? "border-[#20519a] ring-1 ring-[#20519a]/20"
                    : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => goToScene(idx)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#edf3ff] text-xs font-bold font-mono text-[#20519a]">
                      {item.order}
                    </span>
                    <span className="text-xs font-bold text-[#20519a] bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
                      {item.sectionLabel}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {item.titleEn}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      ({item.timestamp})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        item.id,
                        lang === "gu" ? item.voiceoverGu : item.voiceoverEn
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3 h-3" />
                        Copy line
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      English Voiceover
                    </div>
                    <p className="text-slate-700">{item.voiceoverEn}</p>
                  </div>
                  <div className="rounded-lg bg-blue-50/50 border border-blue-200/80 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#20519a] mb-1">
                      Gujarati Voiceover Script
                    </div>
                    <p className="text-slate-800">{item.voiceoverGu}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: 45s Reel Script */}
      {activeSubTab === "reel" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(["en", "gu"] as const).map((code) => (
            <div
              key={code}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {code === "en"
                    ? "45s Reel / WhatsApp Status (English)"
                    : "45s Reel / WhatsApp Status (Gujarati Script)"}
                </h3>
                <button
                  type="button"
                  onClick={() => copyText(`reel_${code}`, REEL_HOOK_SCRIPTS[code])}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedId === `reel_${code}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs leading-relaxed text-slate-800 font-sans">
                {REEL_HOOK_SCRIPTS[code]}
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Download & MP4 Tips */}
      {activeSubTab === "guide" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              HD Video Download &amp; Sharing on WhatsApp / YouTube
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Click <strong>Download Video (.webm)</strong> at the top to export
              the full-screen <strong>1280×720</strong> walkthrough with synced
              audio and music directly in your browser.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
            <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">
                1. Synced HD Export (.webm)
              </div>
              <p className="text-slate-600">
                All 13 voiceover clips are merged into one continuous audio
                track locked to the video clock, so narration stays aligned with
                every screen from start to finish. Keep this tab visible during
                export for smoothest playback.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">
                2. Need MP4 for WhatsApp Status?
              </div>
              <p className="text-slate-600">
                Open the downloaded <code>.webm</code> file in{" "}
                <strong>CapCut</strong>, <strong>Canva</strong>, or{" "}
                <strong>CloudConvert</strong> to convert it to <strong>MP4</strong>{" "}
                in seconds and add your contact number or logo at the end.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
