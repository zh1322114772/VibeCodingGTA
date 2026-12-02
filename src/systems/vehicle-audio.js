export class VehicleAudioSystem {
  constructor() {
    this.AudioContextType = window.AudioContext || window.webkitAudioContext;
    this.context = null;
    this.master = null;
    this.voices = {};
    this.horn = null;
    this.lastHornAt = 0;
    this.hornCount = 0;
    this.volume = 1;
    this.carAudio = null;
  }

  initialize() {
    if (!this.AudioContextType || this.context) return;
    this.context = new this.AudioContextType();

    this.master = this.context.createGain();
    this.master.gain.value = .72 * this.volume;
    this.master.connect(this.context.destination);
    this.voices.car = this.createVoice('sawtooth', 220, 42, 1.85, .045);
    this.voices.plane = this.createVoice('sawtooth', 620, 92, 3.2, .028);
    this.voices.boat = this.createVoice('triangle', 300, 55, 1.7, .032);
    if (this.carAudio) this.configureCar(this.carAudio);
    const hornGain = this.context.createGain();
    hornGain.gain.value = 0;
    const hornMix = this.context.createGain();
    hornMix.gain.value = .55;
    hornMix.connect(hornGain).connect(this.master);
    const hornOscillators = [440, 554.37].map(frequency => {
      const oscillator = this.context.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.connect(hornMix);
      oscillator.start();
      return oscillator;
    });
    this.horn = { gain: hornGain, oscillators: hornOscillators };
  }

  createVoice(type, cutoff, baseFrequency, speedScale, volume) {
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = baseFrequency;
    oscillator.connect(filter).connect(gain).connect(this.master);
    oscillator.start();
    return { oscillator, filter, gain, baseFrequency, speedScale, volume, active: false, currentFrequency: baseFrequency };
  }

  configureCar(profile) {
    this.carAudio = profile;
    const voice = this.voices.car;
    if (!voice || !profile) return;
    voice.oscillator.type = profile.waveform;
    voice.baseFrequency = profile.baseFrequency;
    voice.speedScale = profile.speedScale;
    voice.volume = profile.volume;
    voice.currentFrequency = profile.baseFrequency;
    const now = this.context.currentTime;
    voice.filter.frequency.setTargetAtTime(profile.cutoff, now, .04);
    voice.oscillator.frequency.setTargetAtTime(profile.baseFrequency, now, .04);
    if (voice.active) voice.gain.gain.setTargetAtTime(profile.volume, now, .08);
  }

  unlock() {
    this.initialize();
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
  }

  pause() {
    if (this.context?.state === 'running') this.context.suspend().catch(() => {});
  }

  resume() {
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 1));
    if (this.master && this.context) this.master.gain.setTargetAtTime(.72 * this.volume, this.context.currentTime, .04);
    return this.volume;
  }

  honk() {
    if (!this.context || this.context.state !== 'running' || !this.horn) return false;
    const now = this.context.currentTime;
    if (now - this.lastHornAt < .55) return false;
    this.lastHornAt = now;
    this.hornCount += 1;
    const gain = this.horn.gain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(.22, now + .018);
    gain.setValueAtTime(.22, now + .2);
    gain.linearRampToValueAtTime(0, now + .48);
    return true;
  }

  update({ inCar, inPlane, inBoat, carSpeed, planeSpeed, boatSpeed }) {
    if (!this.context || this.context.state !== 'running') return;
    const active = inCar ? 'car' : inPlane ? 'plane' : inBoat ? 'boat' : null;
    const speeds = { car: carSpeed, plane: planeSpeed, boat: boatSpeed };
    const now = this.context.currentTime;
    for (const [name, voice] of Object.entries(this.voices)) {
      const running = name === active;
      if (voice.active !== running) {
        voice.gain.gain.setTargetAtTime(running ? voice.volume : 0, now, .16);
        voice.active = running;
      }
      const frequency = voice.baseFrequency + Math.abs(speeds[name] || 0) * voice.speedScale;
      if (Math.abs(frequency - voice.currentFrequency) > 1.5) {
        voice.oscillator.frequency.setTargetAtTime(frequency, now, .12);
        voice.currentFrequency = frequency;
      }
    }
  }

  get state() {
    return {
      supported: Boolean(this.AudioContextType),
      context: this.context?.state || (this.AudioContextType ? 'not-created' : 'unavailable'),
      active: Object.entries(this.voices).filter(([, voice]) => voice.active).map(([name]) => name),
      hornReady: Boolean(this.horn),
      hornCount: this.hornCount,
      carAudio: this.carAudio ? { waveform: this.carAudio.waveform, baseFrequency: this.carAudio.baseFrequency, volume: this.carAudio.volume } : null,
    };
  }
}
