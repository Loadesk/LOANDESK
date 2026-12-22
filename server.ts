import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// Dedicated module-scope v1beta client for Gemini 3.8 TTS (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsCache = new Map<string, { wavBuffer: Buffer; mimeType: string }>();
const ALLOWED_TTS_VOICES = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets."
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getImageBetaAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Select a paid Gemini API key in Settings > Secrets."
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      timeout: 300_000,
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

const ALLOWED_DOC_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const ALLOWED_BACKWORK_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
]);

function resolveMimeType(file: Express.Multer.File): string {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (ext === ".xlsx") {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (ext === ".pptx") {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (ext === ".csv") return "text/csv";
  if (ext === ".txt") return "text/plain";
  return file.mimetype;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const anyErr = err as { status?: number; code?: number };
  const status =
    typeof anyErr?.status === "number"
      ? anyErr.status
      : typeof anyErr?.code === "number" && anyErr.code >= 400 && anyErr.code < 600
        ? anyErr.code
        : 500;

  if (status === 403 || raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    return {
      status: status === 500 ? 403 : status,
      message:
        "Gemini API key was rejected or lacks permission for this model. Check or attach a paid API key in Settings > Secrets.",
    };
  }
  if (status === 429 || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Gemini API quota exceeded or this model requires a paid API key. Select a billing-enabled key in Settings > Secrets.",
    };
  }
  return { status, message: raw || "Upstream Gemini API error." };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // --- Studio Gujarati & English Voiceover TTS (gemini-3.8-flash-lite-tts on v1beta) ---
  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Check your key in Settings > Secrets.",
        });
        return;
      }

      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const lang = req.body?.lang === "gu" ? "gu" : "en";
      const requestedVoice =
        typeof req.body?.voice === "string" ? req.body.voice : "Kore";
      const voice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : "Kore";

      if (!rawText) {
        res.status(400).json({ error: "Please provide text to narrate." });
        return;
      }
      if (rawText.length > 2000) {
        res.status(400).json({ error: "Narration text exceeds 2000 character limit." });
        return;
      }

      const cacheKey = `${lang}:${voice}:${rawText}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.setHeader("Content-Type", cached.mimeType);
        res.setHeader("Cache-Control", "private, max-age=3600");
        res.send(cached.wavBuffer);
        return;
      }

      const interaction = (await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: rawText,
            annotations: [
              {
                type: "speech_metadata",
                style:
                  lang === "gu"
                    ? "Warm, clear, fluent native Gujarati business presenter speaking natural standard Gujarati with crisp pronunciation and calm, steady pacing for loan advisors and DSAs"
                    : "Warm, clear, confident Indian English business presenter explaining software to loan advisors",
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: lang === "gu" ? "gu-IN" : "en-IN",
              voice,
            },
          ],
        },
        store: false,
      } as Parameters<typeof audioAi.interactions.create>[0])) as {
        output_audio?: { data?: string; mime_type?: string };
      };

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({
          error: "No audio was returned by the speech service. Please try again.",
        });
        return;
      }

      const mimeType = audio.mime_type || "audio/wav";
      const wavBuffer = Buffer.from(audio.data, "base64");

      if (ttsCache.size >= 40) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, { wavBuffer, mimeType });

      res.setHeader("Content-Type", mimeType);
      res.setHeader("Cache-Control", "private, max-age=3600");
      res.send(wavBuffer);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- Nano Banana 3 Layered SVG Generation (v1beta) ---
  app.post("/api/svg-layering", async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const referenceImage =
        typeof req.body?.referenceImage === "string" ? req.body.referenceImage : "";
      const referenceMime =
        typeof req.body?.referenceMime === "string" ? req.body.referenceMime : "image/png";

      if (!prompt && !referenceImage) {
        res.status(400).json({ error: "Please provide a prompt or reference image." });
        return;
      }

      const imageBetaAi = getImageBetaAiClient();

      const inputContent = referenceImage
        ? [
            {
              type: "image" as const,
              mime_type: referenceMime,
              data: referenceImage.replace(/^data:[^;]+;base64,/, ""),
            },
            {
              type: "text" as const,
              text:
                prompt ||
                "Decompose this visual into clean, clearly named semantic SVG <g> layers with editable <text> elements.",
            },
          ]
        : `${prompt}\n\nOrganize the graphic into clearly separated, semantic <g> layers (such as background, layout cards, chart/icons, and editable <text> labels) with crisp typography and high-contrast colors.`;

      const interaction = await imageBetaAi.interactions.create({
        model: "gemini-nano-banana-3",
        input: inputContent as Parameters<typeof imageBetaAi.interactions.create>[0]["input"],
        generation_config: {
          image_config: { task: "svg_layering" },
          thinking_level: "medium",
        } as Record<string, unknown>,
        store: false,
      });

      let svgCode = "";
      let previewPngDataUrl = "";
      const notes: string[] = [];

      for (const step of interaction.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "image" && block.data) {
              if (block.mime_type === "image/svg+xml") {
                svgCode = Buffer.from(block.data, "base64").toString("utf-8");
              } else {
                const mime = block.mime_type || "image/png";
                previewPngDataUrl = `data:${mime};base64,${block.data}`;
              }
            } else if (block.type === "text" && block.text) {
              notes.push(block.text);
            }
          }
        }
      }

      if (!svgCode && interaction.output_image?.data) {
        if (interaction.output_image.mime_type === "image/svg+xml") {
          svgCode = Buffer.from(interaction.output_image.data, "base64").toString("utf-8");
        } else {
          previewPngDataUrl = `data:${interaction.output_image.mime_type || "image/png"};base64,${interaction.output_image.data}`;
        }
      }

      if (!svgCode) {
        res.status(502).json({
          error:
            "Nano Banana 3 did not return an image/svg+xml layer block. Try a clearer vector/diagram prompt.",
          previewPngDataUrl,
        });
        return;
      }

      res.json({
        svg: svgCode,
        previewPngDataUrl,
        notes: notes.join("\n"),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- Document & File Analysis using gemini-4-hydrogen ---
  app.post("/api/analyze-doc", upload.single("file"), async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: "Please attach a PDF, DOCX, XLSX, or PPTX file." });
        return;
      }

      const mimeType = resolveMimeType(file);
      if (!ALLOWED_DOC_MIMES.has(mimeType)) {
        res.status(400).json({
          error: "Unsupported file type. Upload a .pdf, .docx, .xlsx, or .pptx file.",
        });
        return;
      }

      const instructions =
        typeof req.body?.instructions === "string" && req.body.instructions.trim()
          ? req.body.instructions.trim()
          : "Summarize key points, extract structured financial/loan or entity fields, and highlight any missing items or anomalies.";

      const ai = getAiClient();

      // Use inlineData for files <= 15 MB, or Files API for larger files
      let docBlock:
        | { type: "document"; mime_type: string; data: string }
        | { type: "document"; mime_type: string; uri: string };

      if (file.size <= 15 * 1024 * 1024) {
        docBlock = {
          type: "document",
          mime_type: mimeType,
          data: file.buffer.toString("base64"),
        };
      } else {
        const uploaded = await ai.files.upload({
          file: new Blob([new Uint8Array(file.buffer)], { type: mimeType }),
          config: { mimeType, displayName: file.originalname },
        });
        if (!uploaded.uri) {
          throw new Error("File upload to Gemini Files API failed to return a URI.");
        }
        docBlock = {
          type: "document",
          mime_type: mimeType,
          uri: uploaded.uri,
        };
      }

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction:
          "You are a precision financial and loan underwriting document analyst. Extract factual data strictly from the uploaded file without inventing numbers. Format Indian Rupee values cleanly when present.",
        input: [
          docBlock,
          {
            type: "text",
            text: `Analyze "${file.originalname}". ${instructions}`,
          },
        ] as Parameters<typeof ai.interactions.create>[0]["input"],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              documentTitle: { type: "string" },
              documentType: { type: "string" },
              summary: { type: "string" },
              keyPoints: {
                type: "array",
                items: { type: "string" },
              },
              extractedFields: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    label: { type: "string" },
                    value: { type: "string" },
                    category: { type: "string" },
                  },
                  required: ["label", "value", "category"],
                },
              },
              verificationNotes: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: [
              "documentTitle",
              "documentType",
              "summary",
              "keyPoints",
              "extractedFields",
              "verificationNotes",
            ],
          },
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        throw new Error("No analysis text returned by Gemini.");
      }

      const analysis = JSON.parse(rawJson);
      res.json({
        fileName: file.originalname,
        mimeType,
        fileSize: file.size,
        analysis,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- Grounded Follow-up Q&A on Uploaded Document ---
  app.post("/api/analyze-doc/ask", upload.single("file"), async (req, res) => {
    try {
      const file = req.file;
      const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
      if (!file) {
        res.status(400).json({ error: "Please attach the file to query." });
        return;
      }
      if (!question) {
        res.status(400).json({ error: "Please enter a question." });
        return;
      }

      const mimeType = resolveMimeType(file);
      if (!ALLOWED_DOC_MIMES.has(mimeType)) {
        res.status(400).json({
          error: "Unsupported file type. Upload a .pdf, .docx, .xlsx, or .pptx file.",
        });
        return;
      }

      const ai = getAiClient();

      let docBlock:
        | { type: "document"; mime_type: string; data: string }
        | { type: "document"; mime_type: string; uri: string };

      if (file.size <= 15 * 1024 * 1024) {
        docBlock = {
          type: "document",
          mime_type: mimeType,
          data: file.buffer.toString("base64"),
        };
      } else {
        const uploaded = await ai.files.upload({
          file: new Blob([new Uint8Array(file.buffer)], { type: mimeType }),
          config: { mimeType, displayName: file.originalname },
        });
        if (!uploaded.uri) {
          throw new Error("File upload failed to return a URI.");
        }
        docBlock = {
          type: "document",
          mime_type: mimeType,
          uri: uploaded.uri,
        };
      }

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction:
          "Answer the user's question strictly using evidence from the attached document. Quote exact amounts, dates, sections, or line items. If a detail is not in the document, state that clearly.",
        input: [
          docBlock,
          {
            type: "text",
            text: question,
          },
        ] as Parameters<typeof ai.interactions.create>[0]["input"],
        store: false,
      });

      res.json({
        answer: interaction.output_text?.trim() || "No answer returned.",
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- FOIR Back-Working Extraction (Bank Statement Dr./Cr. or ITR Loan Obligations) ---
  app.post(
    "/api/foir-backwork-extract",
    upload.single("file"),
    async (req, res) => {
      try {
        const file = req.file;
        const kind =
          req.body?.kind === "itr" ? "itr" : "bank_statement";

        if (!file) {
          res.status(400).json({
            error: "Please attach a PDF, XLSX, DOCX, or CSV file.",
          });
          return;
        }

        const mimeType = resolveMimeType(file);
        if (!ALLOWED_BACKWORK_MIMES.has(mimeType)) {
          res.status(400).json({
            error:
              "Unsupported file type. Upload a .pdf, .xlsx, .docx, .csv, or .txt file.",
          });
          return;
        }

        const ai = getAiClient();
        const isPlainText =
          mimeType === "text/csv" || mimeType === "text/plain";

        let docInputBlock:
          | { type: "document"; mime_type: string; data: string }
          | { type: "document"; mime_type: string; uri: string }
          | { type: "text"; text: string };

        if (isPlainText) {
          const textContent = file.buffer.toString("utf-8").slice(0, 180_000);
          docInputBlock = {
            type: "text",
            text: `File "${file.originalname}" (${mimeType}):\n\n${textContent}`,
          };
        } else if (file.size <= 15 * 1024 * 1024) {
          docInputBlock = {
            type: "document",
            mime_type: mimeType,
            data: file.buffer.toString("base64"),
          };
        } else {
          const uploaded = await ai.files.upload({
            file: new Blob([new Uint8Array(file.buffer)], { type: mimeType }),
            config: { mimeType, displayName: file.originalname },
          });
          if (!uploaded.uri) {
            throw new Error("File upload failed to return a URI.");
          }
          docInputBlock = {
            type: "document",
            mime_type: mimeType,
            uri: uploaded.uri,
          };
        }

        if (kind === "bank_statement") {
          const interaction = await ai.interactions.create({
            model: "gemini-4-hydrogen",
            system_instruction:
              "You extract monthly bank statement Debit (Dr./Withdrawal) and Credit (Cr./Deposit) totals in INR strictly from the uploaded document. Never fabricate figures. Sum individual transactions by month if monthly summary totals are not directly printed.",
            input: [
              docInputBlock,
              {
                type: "text",
                text: `Extract month-by-month total Credit (Cr.) and Debit (Dr.) amounts from "${file.originalname}". Use numeric INR values without currency symbols or commas.`,
              },
            ] as Parameters<typeof ai.interactions.create>[0]["input"],
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  accountTitle: { type: "string" },
                  months: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        month: { type: "string" },
                        credits: { type: "number" },
                        debits: { type: "number" },
                      },
                      required: ["month", "credits", "debits"],
                    },
                  },
                  notes: { type: "string" },
                },
                required: ["accountTitle", "months", "notes"],
              },
            },
            store: false,
          });

          const rawJson = interaction.output_text?.trim();
          if (!rawJson) {
            throw new Error("No structured data returned from Gemini.");
          }
          res.json({ kind: "bank_statement", data: JSON.parse(rawJson) });
          return;
        }

        const interaction = await ai.interactions.create({
          model: "gemini-4-hydrogen",
          system_instruction:
            "You extract existing loan obligations from Indian Income Tax Returns (ITR-1/2/3/4/5/6), Computation of Income, Profit & Loss, and Balance Sheet strictly from the uploaded document. Look for Housing Loan Interest (Section 24b), Housing Loan Principal (Section 80C), Education Loan Interest (Section 80E), Interest/Finance Cost on Loans in P&L, and Secured/Unsecured Loans in the Balance Sheet. Never fabricate numbers; use 0 if a value is not stated.",
          input: [
            docInputBlock,
            {
              type: "text",
              text: `Extract all existing loan / borrowing obligations from "${file.originalname}" so monthly EMIs can be back-worked. Provide annualInterest, annualPrincipal, and outstandingPrincipal in numeric INR.`,
            },
          ] as Parameters<typeof ai.interactions.create>[0]["input"],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                assessmentYear: { type: "string" },
                obligations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      label: { type: "string" },
                      annualInterest: { type: "number" },
                      annualPrincipal: { type: "number" },
                      outstandingPrincipal: { type: "number" },
                    },
                    required: [
                      "label",
                      "annualInterest",
                      "annualPrincipal",
                      "outstandingPrincipal",
                    ],
                  },
                },
                notes: { type: "string" },
              },
              required: ["assessmentYear", "obligations", "notes"],
            },
          },
          store: false,
        });

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          throw new Error("No structured data returned from Gemini.");
        }
        res.json({ kind: "itr", data: JSON.parse(rawJson) });
      } catch (err) {
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  );

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Loan Desk server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Loan Desk server:", err);
  process.exit(1);
});
