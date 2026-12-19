// Scriptable stand-in for the Web Speech API, injected with page.addInitScript.
// Tests drive it through window.__sr: say(text, {final}), fail(error), and inspect starts/aborts.
(() => {
  const S = window.__sr = { starts: 0, aborts: 0, stops: 0, active: null, lang: [], failNext: null, failAlways: null, throwOnStart: false, log: [] };
  class FakeSR {
    constructor() { this.lang = ""; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this._res = []; this._ended = false; }
    start() {
      if (S.throwOnStart) throw new DOMException("already started", "InvalidStateError");
      S.starts++; S.lang.push(this.lang); S.log.push("start:" + this.lang);
      const fail = S.failNext || S.failAlways; S.failNext = null;
      if (fail && (!fail.lang || fail.lang === this.lang)) {
        setTimeout(() => { this.onerror && this.onerror({ error: fail.error || fail }); this._end(); }, 5);
        return;
      }
      if (S.active && S.active !== this) S.active._end();
      S.active = this; setTimeout(() => this.onstart && this.onstart(), 1);
    }
    _end() { if (this._ended) return; this._ended = true; if (S.active === this) S.active = null; setTimeout(() => this.onend && this.onend(), 1); }
    stop() { S.stops++; this._end(); }
    abort() { S.aborts++; this._end(); }
    _emit(text, final) {
      const r = [{ transcript: text, confidence: .9 }]; r.isFinal = !!final; r.item = i => r[i];
      this._res = [r]; const results = this._res; results.item = i => results[i];
      this.onresult && this.onresult({ results, resultIndex: 0 });
      if (final) this._end();
    }
  }
  S.say = (text, o) => { if (!S.active) return false; S.active._emit(text, !o || o.final !== false); return true; };
  S.interim = text => S.say(text, { final: false });
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  // Speech synthesis + audio are not needed in tests: keep them silent and instant.
  try { window.speechSynthesis && (window.speechSynthesis.speak = u => setTimeout(() => u.onend && u.onend(), 5)); } catch (e) {}
  // Microphone permission is granted unless a test overrides it.
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
})();
