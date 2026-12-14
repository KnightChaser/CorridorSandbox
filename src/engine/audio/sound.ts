import { AUDIO_MANIFEST, canAllocateVoice, type AudioBus } from './manifest';
import { clips, type Cue, type Play } from './routing';
import type { Camera } from 'three';
import { Vector3 } from 'three';

export interface AudioDiagnostics {
  loadedSamples: number;
  failedSamples: number;
  activeVoices: number;
  suppressed: number;
}

function synth(context: AudioContext, cue: Cue | 'hum') {
  const hum = cue === 'hum';
  const rush = cue === 'swing';
  const glass = cue === 'glass';
  const heavyMetal = cue === 'heavyMetal';
  const pop = cue === 'pop';
  const failure = cue === 'failure';
  const duration = hum ? 1 : rush ? 0.29 : glass ? 0.55 : heavyMetal ? 0.42 : pop ? 0.14 : failure ? 0.22 : cue === 'click' ? 0.045 : 0.16;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  let noise = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    const phase = 2 * Math.PI * t;
    const rawNoise = 2 * Math.random() - 1;
    noise = noise * 0.86 + 0.14 * rawNoise;
    if (hum) {
      data[i] = 0.035 * Math.sin(phase * 120) + 0.012 * Math.sin(phase * 180);
    } else if (rush) {
      data[i] = noise * Math.sin(Math.PI * t / duration) ** 2;
    } else if (glass) {
      // Multi-transient brittle shatter + secondary tinkle bursts
      const initial = rawNoise * Math.exp(-10 * t / duration);
      const secondary = t > 0.06 ? rawNoise * Math.exp(-14 * (t - 0.06) / duration) * 0.6 : 0;
      const shimmer =
        0.38 * Math.sin(phase * 3400) +
        0.28 * Math.sin(phase * 5100) +
        0.2 * Math.sin(phase * 6800);
      data[i] = ((initial + secondary) * 0.72 + shimmer * Math.exp(-11 * t / duration)) * 0.95;
    } else if (heavyMetal) {
      // Deep resonant metal cabinet thud (78 Hz -> 44 Hz) + damped body ring
      const freq = 78 - (34 * t) / duration;
      const thump = 0.85 * Math.sin(2 * Math.PI * freq * t) * Math.exp(-7.5 * t / duration);
      const ring = 0.28 * Math.sin(phase * 165) * Math.exp(-9 * t / duration);
      data[i] = thump + ring + noise * 0.12 * Math.exp(-14 * t / duration);
    } else if (pop) {
      // Clean descending pulse (420 Hz -> 95 Hz) instead of metallic clank
      const freq = 420 - (325 * t) / duration;
      data[i] = 0.55 * Math.sin(2 * Math.PI * freq * t) * Math.exp(-9 * t / duration);
    } else if (failure) {
      // Electrical pop + brief high-frequency crackle
      const popEnv = Math.exp(-18 * t / duration);
      const crackle = rawNoise * Math.exp(-8 * t / duration) * 0.45;
      data[i] = 0.5 * Math.sin(phase * 1450) * popEnv + crackle;
    } else {
      const hz = 520;
      data[i] = (noise + 0.23 * Math.sin(phase * hz)) * Math.exp(-7 * t / duration);
    }
  }
  return buffer;
}

function createCorridorImpulse(context: AudioContext): AudioBuffer {
  const duration = 0.45;
  const length = Math.floor(context.sampleRate * duration);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  let seed = 1337;
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      const decay = Math.exp(-6.5 * (i / length));
      data[i] = nextRand() * decay * 0.35;
    }
  }
  return buffer;
}

function mixer(context: AudioContext) {
  const master = context.createGain();
  master.connect(context.destination);

  const buses: Record<AudioBus, GainNode> = {
    ambience: context.createGain(),
    impacts: context.createGain(),
    actions: context.createGain(),
    footsteps: context.createGain(),
  };

  buses.ambience.gain.value = 0.7;
  buses.impacts.gain.value = 1.0;
  buses.actions.gain.value = 1.0;
  buses.footsteps.gain.value = 0.85;

  for (const bus of Object.values(buses)) {
    bus.connect(master);
  }

  let wetGain: GainNode | undefined;
  if (typeof context.createConvolver === 'function') {
    const convolver = context.createConvolver();
    convolver.buffer = createCorridorImpulse(context);
    wetGain = context.createGain();
    wetGain.gain.value = 0.18;
    buses.impacts.connect(convolver);
    buses.actions.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(master);
  }

  const samples = new Map<string, AudioBuffer>();
  const voices = new Set<AudioBufferSourceNode>();
  const diagnostics = {
    loadedSamples: 0,
    failedSamples: 0,
    suppressed: 0,
  };

  const hum = context.createBufferSource();
  hum.buffer = synth(context, 'hum');
  hum.loop = true;
  hum.connect(buses.ambience);
  master.gain.value = 0;
  hum.start();

  for (const name of Object.values(clips).flat()) {
    void fetch(import.meta.env.BASE_URL + 'audio/' + name + '.ogg')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        samples.set(name, buffer);
        diagnostics.loadedSamples += 1;
      })
      .catch(() => {
        diagnostics.failedSamples += 1;
      });
  }

  const play: Play = (cue, point, level = 0.55) => {
    const spec = AUDIO_MANIFEST[cue];
    if (!canAllocateVoice(voices.size, spec.priority)) {
      diagnostics.suppressed += 1;
      return;
    }

    const sampleCue = cue === 'heavyMetal' ? 'metal' : cue;
    const variants = clips[sampleCue as keyof typeof clips];
    const sample = variants?.[Math.floor(Math.random() * variants.length)];
    if (!samples.has(cue)) samples.set(cue, synth(context, cue));

    const playBuffer = (buffer: AudioBuffer, gainLevel: number, rate: number) => {
      if (!canAllocateVoice(voices.size, spec.priority)) {
        diagnostics.suppressed += 1;
        return;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;

      const gain = context.createGain();
      gain.gain.value = gainLevel;
      source.connect(gain);

      const targetBus = buses[spec.bus];
      const pan = spec.spatial && point ? context.createPanner() : undefined;
      if (pan && point) {
        pan.setPosition(point.x, point.y, point.z);
        pan.refDistance = 4.0;
        gain.connect(pan);
        pan.connect(targetBus);
      } else {
        gain.connect(targetBus);
      }

      source.onended = () => {
        voices.delete(source);
        source.disconnect();
        gain.disconnect();
        pan?.disconnect();
      };
      source.start();
      voices.add(source);
    };

    const [minPitch, maxPitch] = spec.pitchRange;
    const rate = minPitch + Math.random() * (maxPitch - minPitch);
    const oggBuffer = sample ? samples.get(sample) : undefined;

    if (oggBuffer) {
      playBuffer(oggBuffer, cue === 'glass' ? Math.min(1.0, level * 1.45) : level, rate);
      // Layer synthesized brittle glass shatter / deep cabinet thud on top of dry OGG samples
      if (cue === 'glass' || cue === 'heavyMetal') {
        playBuffer(samples.get(cue)!, Math.min(1.0, level * 1.25), 1.0);
      }
    } else {
      playBuffer(samples.get(cue)!, cue === 'glass' ? Math.min(1.0, level * 1.45) : level, rate);
    }
  };

  return {
    master,
    play,
    getDiagnostics: (): AudioDiagnostics => ({
      loadedSamples: diagnostics.loadedSamples,
      failedSamples: diagnostics.failedSamples,
      activeVoices: voices.size,
      suppressed: diagnostics.suppressed,
    }),
    stop() {
      for (const voice of voices) voice.stop();
      voices.clear();
    },
  };
}

export function createAudio() {
  let context: AudioContext | undefined;
  let mix: ReturnType<typeof mixer> | undefined;
  let active = false;
  let volume = 0.35;
  const forward = new Vector3();
  const up = new Vector3();
  function silence() {
    active = false;
    void context?.close().catch(() => {});
    context = mix = undefined;
  }
  const play: Play = (...args) => {
    if (!active || !volume) return;
    try { mix?.play(...args); } catch { silence(); }
  };
  return {
    play,
    getDiagnostics: (): AudioDiagnostics =>
      mix?.getDiagnostics() ?? { loadedSamples: 0, failedSamples: 0, activeVoices: 0, suppressed: 0 },
    unlock() {
      try {
        context ??= new AudioContext();
        mix ??= mixer(context);
        void context.resume().catch(() => {});
      } catch { silence(); }
    },
    volume(value: number) {
      volume = value;
      if (mix && active) mix.master.gain.value = volume;
    },
    pause(paused: boolean) {
      active = !paused;
      if (!mix) return;
      mix.master.gain.value = paused ? 0 : volume;
      if (paused) {
        mix.stop();
        void context?.suspend().catch(() => {});
      }
    },
    listen(camera: Camera) {
      if (!active || !context) return;
      try {
        const { x, y, z } = camera.position;
        forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
        up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        context.listener.setPosition(x, y, z);
        context.listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
      } catch { silence(); }
    },
    dispose: silence,
  };
}
