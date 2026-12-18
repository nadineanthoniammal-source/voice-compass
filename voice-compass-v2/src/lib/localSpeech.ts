// Offline microphone recognition. It looks like the browser's SpeechRecognition,
// but the audio is understood by the speech model running on this computer (see stt-server.ts).

type Handler = ((event: any) => void) | null;
const SECONDS_TO_WAIT = 8;
const MAX_SECONDS = 25;

export class LocalRecognition {
  continuous = false;
  interimResults = true;
  lang = 'en-US';
  onresult: Handler = null;
  onend: Handler = null;
  onerror: Handler = null;
  onstart: Handler = null;

  private running = false;
  private id = '';
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private heard = '';
  private timer = 0;
  private startedAt = 0;

  async start() {
    if (this.running) return;
    this.running = true;
    this.heard = '';
    this.startedAt = Date.now();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      return this.fail('not-allowed');
    }
    try {
      const started = await fetch('/stt/start', { method: 'POST' });
      if (!started.ok) throw new Error((await started.json()).error);
      this.id = (await started.json()).id;
    } catch {
      return this.fail('network');
    }
    if (!this.running) return this.release();

    this.context = new AudioContext();
    const input = this.context.createMediaStreamSource(this.stream);
    this.processor = this.context.createScriptProcessor(4096, 1, 1);
    const ratio = this.context.sampleRate / 16000;
    this.processor.onaudioprocess = (event) => {
      if (!this.running) return;
      const data = event.inputBuffer.getChannelData(0);
      const out = new Int16Array(Math.floor(data.length / ratio));
      for (let i = 0; i < out.length; i++) {
        // average the samples that fall into each 16 kHz step
        let sum = 0, count = 0;
        for (let j = Math.floor(i * ratio); j < Math.floor((i + 1) * ratio) && j < data.length; j++, count++) sum += data[j];
        out[i] = Math.max(-1, Math.min(1, sum / Math.max(1, count))) * 32767;
      }
      this.queue = this.queue.then(() => this.send('audio', out.buffer));
    };
    input.connect(this.processor);
    this.processor.connect(this.context.destination);
    this.onstart?.({});
    this.timer = window.setInterval(() => {
      const seconds = (Date.now() - this.startedAt) / 1000;
      if (seconds > MAX_SECONDS || (!this.heard && seconds > SECONDS_TO_WAIT)) this.finish(false);
    }, 500);
  }

  private async send(action: 'audio' | 'stop', body?: ArrayBuffer) {
    if (!this.id) return;
    try {
      const res = await fetch(`/stt/${action}?id=${this.id}`, { method: 'POST', body });
      const { text, endpoint } = await res.json();
      if (text) this.heard = text;
      if (text) this.emit(text, !!endpoint);
      if (endpoint && this.running) this.finish(false, true);
    } catch {
      this.fail('network');
    }
  }

  private emit(text: string, isFinal: boolean) {
    this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text, confidence: 1 }], { isFinal, length: 1 })] });
  }

  private release() {
    window.clearInterval(this.timer);
    this.processor?.disconnect();
    this.context?.close().catch(() => {});
    this.stream?.getTracks().forEach((t) => t.stop());
    this.processor = null;
    this.context = null;
    this.stream = null;
    this.id = '';
  }

  private finish(sendResult: boolean, alreadyFinal = false) {
    if (!this.running) return;
    this.running = false;
    const id = this.id;
    const spoke = this.heard;
    this.release();
    this.id = id;
    const done = () => {
      this.id = '';
      if (!spoke && !alreadyFinal) this.onerror?.({ error: 'no-speech' });
      this.onend?.({});
    };
    if (sendResult && id) this.queue.then(() => this.send('stop')).then(done);
    else done();
  }

  private fail(error: string) {
    this.running = false;
    this.release();
    this.onerror?.({ error });
    this.onend?.({});
  }

  stop() { this.finish(true); }
  abort() {
    if (!this.running) return;
    this.running = false;
    this.release();
    this.onend?.({});
  }
}
