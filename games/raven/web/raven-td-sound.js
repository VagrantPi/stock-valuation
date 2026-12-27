// 塔防版的音效：Web Audio 現場合成，沒有音檔。材質是糧袋、木頭、羊、雪；沒有人聲、硬幣聲，牧場漲跌不出聲。
let ac = null, on = true;
export const setSound = (v) => { on = v; };
/** 瀏覽器規定要先有點擊才能出聲；第一次點擊時叫一次。 */
export function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch { /* 不支援就安靜地玩 */ } }
const env = (vol, at, len, attack = 0.005) => { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(ac.destination); return g; };
/** 沙沙聲、木頭聲：一段雜訊過濾。 */
function noise(freq, q, vol, len, at = 0, attack) { const n = Math.ceil(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; s.connect(f).connect(env(vol, at, len, attack)); s.start(ac.currentTime + at); }
function tone(freq, type, vol, len, at = 0, to = freq) { const o = ac.createOscillator(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(env(vol, at, len)); o.start(t); o.stop(t + len); }
const wood = (f, vol = 0.25, at = 0) => { tone(f, "sine", vol, 0.12, at, f * 0.7); noise(f * 4, 3, vol * 0.6, 0.05, at); }, pluck = (f, at = 0) => tone(f, "triangle", 0.16, 0.9, at);
const S = {
  page: () => noise(1800, 0.8, 0.05, 0.12), go: () => { wood(220); wood(165, 0.2, 0.11); },
  granary: () => [0, 0.07, 0.15].forEach((t) => noise(2600, 1, 0.12, 0.12, t)), up: () => { [0, 0.07].forEach((t) => noise(2600, 1, 0.12, 0.12, t)); wood(260, 0.25, 0.16); },
  ranch: () => { const o = ac.createOscillator(), v = ac.createOscillator(), k = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime; o.type = "sawtooth"; o.frequency.value = 330; v.frequency.value = 11; k.gain.value = 22; v.connect(k).connect(o.frequency); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 2; o.connect(f).connect(env(0.12, 0, 0.5, 0.04)); o.start(t); v.start(t); o.stop(t + 0.5); v.stop(t + 0.5); },
  insure: () => { wood(300); wood(300, 0.2, 0.13); wood(380, 0.2, 0.26); }, sell: () => { wood(200); noise(700, 1, 0.12, 0.25, 0.05); },
  fixed: () => wood(420, 0.1), covered: () => { wood(330); pluck(392, 0.05); }, leak: () => { tone(110, "sine", 0.4, 0.3, 0, 60); noise(300, 1, 0.2, 0.2); }, debt: () => S.leak(), empty: () => noise(900, 2, 0.12, 0.3),
  loki: () => { noise(600, 4, 0.12, 1.4, 0, 0.5); tone(233, "sawtooth", 0.02, 1.2, 0.1, 208); }, cold: () => noise(420, 2, 0.25, 2.2, 0, 0.9),
  win: () => [0, 0.28, 0.56].forEach((t) => pluck(392, t)), lose: () => { wood(140, 0.3); wood(105, 0.3, 0.35); },
};
export function play(name) { if (on && ac?.state === "running") S[name](); }
