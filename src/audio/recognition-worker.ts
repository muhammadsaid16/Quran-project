/**
 * Web Worker for Offline Streaming Speech Recognition via sherpa-onnx WASM
 *
 * Runs completely off the main UI thread to prevent UI micro-stutters or frame drops.
 * Emits incremental token events, timestamps, and confidence scores as audio chunks arrive.
 *
 * Message contract
 * ----------------
 * The worker accepts BOTH envelopes so it can be driven by either the raw
 * AudioWorklet (`{ type, pcm, rms, ... }`) or the normalised
 * (`{ type, payload: { ... } }`) form:
 *
 *   in : { type: 'init', modelPath?, modelChunks?, tokensPath?, wasmPath?, config? }
 *        { type: 'start_stream' }
 *        { type: 'audio_chunk', pcm, sampleRate?, isFinal? }
 *        { type: 'stop_stream' } | { type: 'reset' } | { type: 'free' }
 *   out: { type: 'ready' | 'stream_started' | 'token' | 'partial_result'
 *                | 'final_result' | 'stream_reset' | 'freed' | 'error' }
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export const RECOGNITION_WORKER_CODE = `
let sherpa = null;
let mod = null;
let recognizer = null;
let activeStream = null;
let lastEmittedTokenIndex = 0;
let streamStartTime = 0;
let totalAudioSamplesProcessed = 0;

/** Accepts both { type, payload } and the flat AudioWorklet message shape. */
function normalizeMessage(event) {
  const data = (event && event.data) || {};
  const payload =
    data.payload && typeof data.payload === 'object' ? data.payload : data;
  return { type: data.type, payload: payload };
}

function toAbsolute(path) {
  if (!path) return path;
  return path.charAt(0) === '/' ? path : '/' + path;
}

/** Resolves a root-relative path against the page origin (blob workers). */
function absoluteUrl(path) {
  const p = toAbsolute(path);
  const origin = (self.location && self.location.origin) || '';
  if (origin && origin !== 'null') return origin + p;
  return p;
}

async function loadWasmModule(wasmPath) {
  if (sherpa && mod) return sherpa;

  // The Sherpa loader is an ES module (index.js ends with an export), so
  // importScripts() cannot load it. Dynamic import() works in a worker.
  const dynamicImport = new Function('url', 'return import(url)');
  const namespace = await dynamicImport(absoluteUrl(wasmPath || '/sherpa-wasm/index.js'));

  if (!namespace || typeof namespace.initASRModule !== 'function') {
    throw new Error('Sherpa WASM loader did not expose initASRModule()');
  }

  sherpa = namespace;
  mod = await namespace.initASRModule();
  return namespace;
}

async function fetchBytes(url) {
  const resp = await fetch(url);
  const contentType = resp.headers.get('content-type') || '';
  if (!resp.ok || contentType.indexOf('text/html') !== -1) {
    throw new Error('Failed to fetch ' + url + ' (' + resp.status + ')');
  }
  return new Uint8Array(await resp.arrayBuffer());
}

async function initRecognizer(payload) {
  const config = payload.config || {};
  await loadWasmModule(payload.wasmPath);

  const chunkUrls =
    Array.isArray(payload.modelChunks) && payload.modelChunks.length > 0
      ? payload.modelChunks
      : null;

  let modelBytes;
  if (chunkUrls) {
    const parts = await Promise.all(chunkUrls.map(function (u) {
      return fetchBytes(absoluteUrl(u));
    }));
    const total = parts.reduce(function (sum, part) {
      return sum + part.byteLength;
    }, 0);
    modelBytes = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < parts.length; i++) {
      modelBytes.set(parts[i], offset);
      offset += parts[i].byteLength;
    }
  } else {
    const single = payload.modelPath || '/models/zipformer_p_arabic_v3.2.int8.onnx';
    modelBytes = await fetchBytes(absoluteUrl(single));
  }

  const tokensUrl = absoluteUrl(payload.tokensPath || '/models/tokens.txt');
  const tokensResp = await fetch(tokensUrl);
  const tokensText = await tokensResp.text();
  if (!tokensResp.ok || !tokensText || tokensText.length < 50) {
    throw new Error('Failed to fetch tokens from ' + tokensUrl);
  }

  try { mod.FS_unlink('/worker_model.onnx'); } catch (ignored) {}
  try { mod.FS_unlink('/worker_tokens.txt'); } catch (ignored) {}

  mod.FS_createDataFile('/', 'worker_model.onnx', modelBytes, true, true, true);
  mod.FS_createDataFile(
    '/',
    'worker_tokens.txt',
    new TextEncoder().encode(tokensText),
    true,
    true,
    true
  );

  const createOnlineRecognizer = sherpa.createOnlineRecognizer;
  if (typeof createOnlineRecognizer !== 'function') {
    throw new Error('Sherpa module did not expose createOnlineRecognizer()');
  }
  const types = sherpa.OnlineRecognizerTypes || {};

  recognizer = createOnlineRecognizer(mod, {
    type: types.Zipformer2CTC,
    featConfig: {
      sampleRate: config.sampleRate || 16000,
      featureDim: config.featureDim || 80,
    },
    modelConfig: {
      zipformer2Ctc: { model: '/worker_model.onnx' },
      tokens: '/worker_tokens.txt',
      numThreads: config.numThreads || 1,
      provider: 'cpu',
      debug: 0,
    },
    decodingMethod: config.decodingMethod || 'greedy_search',
    enableEndpoint: 0,
  });
}

self.onmessage = async (event) => {
  const message = normalizeMessage(event);
  const type = message.type;
  const payload = message.payload || {};

  try {
    switch (type) {
      case 'init': {
        await initRecognizer(payload);
        self.postMessage({ type: 'ready' });
        break;
      }

      case 'start_stream': {
        if (!recognizer) {
          throw new Error('Recognizer not initialized');
        }
        if (activeStream) {
          activeStream.free();
        }
        activeStream = recognizer.createStream();
        lastEmittedTokenIndex = 0;
        streamStartTime = Date.now();
        totalAudioSamplesProcessed = 0;
        self.postMessage({ type: 'stream_started' });
        break;
      }

      case 'audio_chunk': {
        if (!recognizer || !activeStream) {
          return;
        }

        const pcm = payload.pcm || payload.samples;
        if (!pcm || typeof pcm.length !== 'number') {
          return;
        }
        const sampleRate = payload.sampleRate || 16000;
        const isFinal = payload.isFinal === true || payload.isFinal === 'true';
        totalAudioSamplesProcessed += pcm.length;

        // Feed waveform to OnlineStream
        activeStream.acceptWaveform(sampleRate, pcm);

        // Decode ready frames
        while (recognizer.isReady(activeStream)) {
          recognizer.decode(activeStream);
        }

        const result = recognizer.getResult(activeStream);

        // Emit new streaming tokens
        if (result.tokens && result.tokens.length > lastEmittedTokenIndex) {
          for (let i = lastEmittedTokenIndex; i < result.tokens.length; i++) {
            const token = result.tokens[i];
            const timestamp = (result.timestamps && result.timestamps[i]) || 0;
            const rawConfidence = result.ys_probs && result.ys_probs[i];
            const confidence =
              typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)
                ? Number(rawConfidence.toFixed(4))
                : undefined;

            self.postMessage({
              type: 'token',
              payload: {
                token: token,
                timestampMs: Math.round(timestamp * 1000),
                confidence: confidence,
                index: i,
                isFinal: false,
              },
            });
          }
          lastEmittedTokenIndex = result.tokens.length;
        }

        // Emit partial transcription
        self.postMessage({
          type: 'partial_result',
          payload: {
            text: result.text || '',
            tokens: result.tokens || [],
            timestamps: result.timestamps || [],
            confidences: result.ys_probs || [],
          },
        });

        if (isFinal) {
          finishStream();
        }
        break;
      }

      case 'stop_stream': {
        finishStream();
        break;
      }

      case 'reset': {
        if (activeStream) {
          activeStream.free();
          activeStream = null;
        }
        lastEmittedTokenIndex = 0;
        totalAudioSamplesProcessed = 0;
        self.postMessage({ type: 'stream_reset' });
        break;
      }

      case 'free': {
        if (activeStream) {
          activeStream.free();
          activeStream = null;
        }
        if (recognizer) {
          recognizer.free();
          recognizer = null;
        }
        self.postMessage({ type: 'freed' });
        break;
      }
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      payload: { message: (err && err.message) || String(err) },
    });
  }
};

function finishStream() {
  if (!recognizer || !activeStream) return;

  activeStream.inputFinished();
  while (recognizer.isReady(activeStream)) {
    recognizer.decode(activeStream);
  }

  const finalRes = recognizer.getResult(activeStream);
  const now = Date.now();
  const inferenceTimeMs = now - streamStartTime;
  const audioDurationMs = (totalAudioSamplesProcessed / 16000) * 1000;
  const rtf = audioDurationMs > 0 ? inferenceTimeMs / audioDurationMs : 0;

  // Emit any remaining tokens
  if (finalRes.tokens && finalRes.tokens.length > lastEmittedTokenIndex) {
    for (let i = lastEmittedTokenIndex; i < finalRes.tokens.length; i++) {
      const rawConfidence = finalRes.ys_probs && finalRes.ys_probs[i];
      self.postMessage({
        type: 'token',
        payload: {
          token: finalRes.tokens[i],
          timestampMs: Math.round(
            ((finalRes.timestamps && finalRes.timestamps[i]) || 0) * 1000
          ),
          confidence:
            typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)
              ? Number(rawConfidence.toFixed(4))
              : undefined,
          index: i,
          isFinal: true,
        },
      });
    }
    lastEmittedTokenIndex = finalRes.tokens.length;
  }

  self.postMessage({
    type: 'final_result',
    payload: {
      text: finalRes.text || '',
      tokens: finalRes.tokens || [],
      timestamps: finalRes.timestamps || [],
      confidences: finalRes.ys_probs || [],
      durationMs: audioDurationMs,
      inferenceTimeMs: inferenceTimeMs,
      realTimeFactor: Number(rtf.toFixed(4)),
    },
  });

  activeStream.free();
  activeStream = null;
}
`;

/**
 * Returns a Blob URL for initializing the recognition web worker.
 */
export function getRecognitionWorkerBlobUrl(): string {
  const blob = new Blob([RECOGNITION_WORKER_CODE], {
    type: 'application/javascript',
  });
  return URL.createObjectURL(blob);
}
