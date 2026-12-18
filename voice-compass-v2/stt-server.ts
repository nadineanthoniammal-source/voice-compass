// Offline speech recognition that runs on this computer (no internet needed).
// The browser sends microphone audio to /stt/* and gets the recognised words back.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import type { Plugin } from "vite";

const require = createRequire(import.meta.url);
const MODEL_DIR = path.resolve(__dirname, "stt-model/sherpa-onnx-streaming-zipformer-en-kroko-2025-08-06");

let sherpa: any;
let recognizer: any;
const sessions = new Map<string, { stream: any; last: string }>();

function load() {
  if (recognizer) return recognizer;
  if (!fs.existsSync(path.join(MODEL_DIR, "encoder.onnx"))) throw new Error("Offline speech model not found in the stt-model folder");
  sherpa = require("sherpa-onnx-node");
  recognizer = new sherpa.OnlineRecognizer({
    featConfig: { sampleRate: 16000, featureDim: 80 },
    modelConfig: {
      transducer: {
        encoder: path.join(MODEL_DIR, "encoder.onnx"),
        decoder: path.join(MODEL_DIR, "decoder.onnx"),
        joiner: path.join(MODEL_DIR, "joiner.onnx"),
      },
      tokens: path.join(MODEL_DIR, "tokens.txt"),
      numThreads: 2,
      provider: "cpu",
      debug: 0,
    },
    decodingMethod: "greedy_search",
    enableEndpoint: 1,
    rule1MinTrailingSilence: 2.4,
    rule2MinTrailingSilence: 1.0,
    rule3MinUtteranceLength: 20,
  });
  return recognizer;
}

const readBody = (req: any) =>
  new Promise<Buffer>((resolve) => {
    const parts: Buffer[] = [];
    req.on("data", (c: Buffer) => parts.push(c));
    req.on("end", () => resolve(Buffer.concat(parts)));
  });

const decode = (stream: any) => {
  const r = recognizer;
  while (r.isReady(stream)) r.decode(stream);
  return String(r.getResult(stream).text ?? "").trim();
};

function attach(server: { middlewares: any }) {
  server.middlewares.use("/stt", async (req: any, res: any) => {
    const url = new URL(req.url, "http://local");
    const send = (data: object, code = 200) => {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
    };
    try {
      if (url.pathname === "/health") return send({ ok: fs.existsSync(path.join(MODEL_DIR, "encoder.onnx")) });
      const rec = load();
      if (url.pathname === "/start") {
        const id = Math.random().toString(36).slice(2);
        sessions.set(id, { stream: rec.createStream(), last: "" });
        if (sessions.size > 5) sessions.delete(sessions.keys().next().value as string);
        return send({ id });
      }
      const session = sessions.get(url.searchParams.get("id") ?? "");
      if (!session) return send({ error: "unknown session" }, 404);
      const { stream } = session;

      if (url.pathname === "/audio") {
        const body = await readBody(req);
        const pcm = new Int16Array(body.buffer, body.byteOffset, Math.floor(body.length / 2));
        const samples = new Float32Array(pcm.length);
        for (let i = 0; i < pcm.length; i++) samples[i] = pcm[i] / 32768;
        stream.acceptWaveform({ sampleRate: 16000, samples });
        const text = decode(stream);
        const endpoint = !!rec.isEndpoint(stream);
        if (endpoint) sessions.delete(url.searchParams.get("id")!);
        return send({ text, endpoint });
      }
      if (url.pathname === "/stop") {
        stream.acceptWaveform({ sampleRate: 16000, samples: new Float32Array(8000) }); // half a second of silence flushes the last word
        stream.inputFinished();
        const text = decode(stream);
        sessions.delete(url.searchParams.get("id")!);
        return send({ text, endpoint: true });
      }
      return send({ error: "not found" }, 404);
    } catch (error) {
      return send({ error: (error as Error).message }, 500);
    }
  });
}

export const offlineSpeech = (): Plugin => ({
  name: "offline-speech",
  configureServer: attach,
  configurePreviewServer: attach,
});
