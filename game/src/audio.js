// audio.js — one job: procedural sound. Wind, fire crackle, pickup blips,
// torch hits and build chimes — all synthesized with WebAudio, no assets,
// and silent until the player first interacts (autoplay policy).
(function () {
  window.SW = window.SW || {};
  var ctx = null;
  var master = null;
  var muted = false;

  function ensureAudio() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      startWind();
      return true;
    } catch (e) {
      return false;
    }
  }

  function noiseBuffer(seconds) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startWind() {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    var filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 320;
    var g = ctx.createGain();
    g.gain.value = 0.05;
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    lfo.start();
  }

  function blip(freqA, freqB, dur, vol, type) {
    if (!ensureAudio() || muted) return;
    try {
      var o = ctx.createOscillator();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freqA, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(freqB, ctx.currentTime + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch (e) { /* audio is garnish, never fatal */ }
  }

  function noiseBurst(dur, vol, freq) {
    if (!ensureAudio() || muted) return;
    try {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer(dur);
      var filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start();
    } catch (e) { /* audio is garnish, never fatal */ }
  }

  window.SW.unlockAudio = function () {
    ensureAudio();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
  window.SW.toggleMute = function () {
    muted = !muted;
    return muted;
  };
  window.SW.playPickup = function () { blip(660, 990, 0.14, 0.25, 'triangle'); };
  window.SW.playHit = function () { noiseBurst(0.18, 0.4, 900); blip(220, 90, 0.16, 0.3, 'square'); };
  window.SW.playHurt = function () { blip(180, 70, 0.3, 0.35, 'sawtooth'); };
  window.SW.playBuild = function () {
    blip(523, 523, 0.12, 0.25, 'triangle');
    setTimeout(function () { blip(659, 659, 0.12, 0.25, 'triangle'); }, 110);
    setTimeout(function () { blip(784, 784, 0.2, 0.25, 'triangle'); }, 220);
  };
  window.SW.playCrackle = function () {
    if (SW.rng() < 0.4) noiseBurst(0.05, 0.08, 2400);
  };
})();
