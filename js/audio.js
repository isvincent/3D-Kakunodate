// 聲音：臺灣華語語音解說（Web Speech）與 Tone.js 配樂、環境音、音效
import { clamp } from './kit.js';

/* ---------- 語音 ---------- */
export class Voice {
  constructor() { this.rate = 1; this.on = true; this.id = 0; this.voice = null; this.syn = window.speechSynthesis; const pick = () => { const v = this.syn ? this.syn.getVoices() : [], tw = v.filter(x => /zh[-_]TW/i.test(x.lang)); this.voice = tw.find(x => /natural|online/i.test(x.name)) || tw.find(x => /google/i.test(x.name)) || tw[0] || null; }; if (this.syn) { pick(); this.syn.addEventListener?.('voiceschanged', pick); } }
  static split(t) { return t.match(/[^。！？]+[。！？]?/g) || [t]; }
  // 逐句播放；沒有臺灣華語語音時改用字幕計時
  say(text, { onLine, onEnd } = {}) {
    this.stop(); const id = this.id, L = Voice.split(text); let i = 0;
    const next = () => {
      if (id !== this.id) return; if (i >= L.length) { this.talking = false; onEnd && onEnd(); return; }
      const s = L[i]; onLine && onLine(i); i++; this.talking = true; const est = (s.length * 215 + 450) / this.rate; let done = false; const fin = () => { if (done) return; done = true; clearTimeout(this.tm); next(); };
      if (this.on && this.voice) { const u = new SpeechSynthesisUtterance(s.replace(/E6系/g, 'E 六系').replace(/UNESCO/g, '聯合國教科文組織')); u.voice = this.voice; u.lang = 'zh-TW'; u.rate = this.rate; u.onend = () => { if (id === this.id) setTimeout(fin, 110); }; u.onerror = () => { if (id === this.id) { clearTimeout(this.tm); this.tm = setTimeout(fin, est); } }; this.u = u; this.syn.speak(u); this.tm = setTimeout(fin, est * 2.4 + 5000); }
      else this.tm = setTimeout(fin, est);
    }; next();
  }
  stop() { this.id++; clearTimeout(this.tm); this.talking = false; if (this.syn) this.syn.cancel(); }
}

/* ---------- 配樂與音效 ---------- */
export class Sound {
  constructor() { this.on = false; this.mode = 'none'; this.season = 'spring'; this.night = 0; }
  async load() {
    if (this.T) return; if (!window.Tone) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/Tone.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
    const T = this.T = window.Tone; await T.start(); this.master = new T.Volume(-60).toDestination(); this.bus = new T.Volume(0).connect(this.master); const rev = new T.Freeverb({ roomSize: .74, dampening: 2600, wet: .32 }).connect(this.bus);
    this.koto = new T.PolySynth(T.Synth, { oscillator: { type: 'fmtriangle', modulationIndex: 3, harmonicity: 2 }, envelope: { attack: .003, decay: 1.3, sustain: 0, release: 1.2 } }).connect(rev); this.koto.volume.value = -15;
    this.flute = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .09, decay: .2, sustain: .6, release: .5 }, portamento: .03 }).connect(new T.Vibrato(5.2, .1).connect(rev)); this.flute.volume.value = -17;
    this.taiko = new T.MembraneSynth({ pitchDecay: .06, octaves: 3.4, envelope: { attack: .002, decay: .55, sustain: 0, release: .5 } }).connect(rev); this.taiko.volume.value = -9;
    this.click = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: .001, decay: .07, sustain: 0 } }).connect(rev); this.click.volume.value = -14; this.bell = new T.MetalSynth({ envelope: { attack: .001, decay: .5, release: .2 }, harmonicity: 5.1, modulationIndex: 14, resonance: 3200, octaves: 1.1 }).connect(rev); this.bell.volume.value = -32;
    const amb = (type, f, q, bp = 'lowpass') => { const v = new T.Volume(-60).connect(this.bus), fl = new T.Filter({ frequency: f, type: bp, Q: q }).connect(v), n = new T.Noise(type).connect(fl); n.start(); return { v, fl }; };
    this.river = amb('brown', 900, .4); this.wind = amb('pink', 420, 1.2, 'bandpass'); this.cicada = amb('white', 4700, 9, 'bandpass'); this.rain = amb('white', 2600, .3); this.lfo = new T.Tremolo(7, .9).start(); this.cicada.fl.disconnect(); this.cicada.fl.chain(this.lfo, this.cicada.v);
    const sc = ['D3', 'G3', 'A3', 'Bb3', 'D4', 'Eb4', 'G4', 'A4', 'Bb4', 'D5', 'Eb5']; let p = 4, k = 0;
    this.loop = new T.Loop(t => { k++; if (this.mode === 'festival') { const b = k % 16; if ([0, 3, 6, 8, 10, 12, 14].includes(b)) this.taiko.triggerAttackRelease(b % 8 ? 'A2' : 'D2', '8n', t, b % 8 ? .4 : .85); if (b % 2 === 0) this.click.triggerAttackRelease('32n', t, .3); if (b % 4 === 0 || Math.random() > .62) this.flute.triggerAttackRelease(['A5', 'Bb5', 'D5', 'Eb5', 'G5'][(k * 7 + (k >> 2)) % 5], '8n', t, .5); return; }
      if (k % 2 && Math.random() > .3) return; if (Math.random() > .74) return; p = clamp(p + Math.floor(Math.random() * 5) - 2, 0, sc.length - 1); this.koto.triggerAttackRelease(sc[p], '2n', t, .35 + Math.random() * .4); if (k % 16 === 0) this.koto.triggerAttackRelease([sc[0], sc[2]], '1n', t + .02, .4); if (k % 32 === 20) this.flute.triggerAttackRelease(sc[6 + Math.floor(Math.random() * 4)], '2n', t, .25); }, '8n'); T.Transport.bpm.value = 76; this.loop.start(0);
  }
  async toggle(v = !this.on) { if (v) { await this.load(); this.T.Transport.start(); this.master.volume.rampTo(-4, 1); } else if (this.T) { this.master.volume.rampTo(-60, .5); this.T.Transport.pause(); } this.on = v; return v; }
  duck(v) { if (this.on && v !== this._d) { this._d = v; this.bus.volume.rampTo(v ? -11 : 0, .5); } }
  ambience({ river, season, weather, night, mode }) { if (!this.on) return; if (mode !== this.mode) { this.mode = mode; this.T.Transport.bpm.value = mode === 'festival' ? 128 : 76; } const r = (n, v) => this[n].v.volume.rampTo(v, .8); r('river', lerpDb(river, 10, 150, -15, -48)); r('wind', weather === 'snow' ? -21 : weather === 'clear' ? -36 : -25); r('cicada', season === 'summer' && weather !== 'rain' ? (night > .5 ? -40 : -31) : -70); r('rain', weather === 'rain' ? -20 : -70); }
  fx(n) {
    if (!this.on) return; const t = this.T.now() + .02, K = (a, d = 0, v = .7) => this.koto.triggerAttackRelease(a, '4n', t + d, v);
    ({ select: () => { K('D5'); K('A5', .09); }, stamp: () => { this.taiko.triggerAttackRelease('C2', '8n', t); K('D5', .12); K('G5', .22); K('A5', .32); }, chime: () => ['G5', 'E5', 'C5', 'G4'].forEach((a, i) => K(a, i * .28)), clash: () => { this.taiko.triggerAttackRelease('A1', '2n', t, 1); this.click.triggerAttackRelease('8n', t, 1); this.taiko.triggerAttackRelease('E2', '4n', t + .14, .8); }, lid: () => { K('Bb3', 1.2, .3); K('D5', 4.4, .5); }, bark: () => { for (const d of [0, .24]) { this.taiko.triggerAttackRelease('G4', '32n', t + d, .7); this.click.triggerAttackRelease('32n', t + d, .6); } }, ok: () => { K('D5'); K('G5', .1); K('D6', .2); }, no: () => { K('Eb4'); K('D4', .15); }, bell: () => this.bell.triggerAttackRelease('C5', '8n', t, .6), hit: () => this.click.triggerAttackRelease('64n', t, .5) })[n]?.();
  }
}
const lerpDb = (v, a, b, x, y) => x + (y - x) * clamp((v - a) / (b - a), 0, 1);
