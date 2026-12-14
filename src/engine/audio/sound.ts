import { clips, hasRoom, type Cue, type Play } from './routing';
import type { Camera } from 'three';
import { Vector3 } from 'three';

function synth(context: AudioContext, cue: Cue | 'hum') {
  const hum = cue === 'hum';
  const rush = cue === 'swing';
  const duration = hum ? 1 : rush ? 0.29 : cue === 'click' ? 0.045 : 0.16;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const data = buffer.getChannelData(0);
  let noise = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    const phase = 2 * Math.PI * t;
    noise = noise * 0.86 + 0.14 * (2 * Math.random() - 1);
    if (hum) data[i] = 0.035 * Math.sin(phase * 120) + 0.012 * Math.sin(phase * 180);
    else if (rush) data[i] = noise * Math.sin(Math.PI * t / duration) ** 2;
    else {
      const hz = cue === 'failure' ? 1650 : cue === 'pop' ? 110 : 520;
      data[i] = (noise + 0.23 * Math.sin(phase * hz)) * Math.exp(-7 * t / duration);
    }
  }
  return buffer;
}

function mixer(context: AudioContext) {
  const master = context.createGain();
  master.connect(context.destination);
  const samples = new Map<string, AudioBuffer>();
  const voices = new Set<AudioBufferSourceNode>();
  const hum = context.createBufferSource();
  hum.buffer = synth(context, 'hum');
  hum.loop = true;
  hum.connect(master);
  master.gain.value = 0;
  hum.start();

  for (const name of Object.values(clips).flat()) {
    void fetch(import.meta.env.BASE_URL + 'audio/' + name + '.ogg').then(response => response.arrayBuffer())
      .then(bytes => context.decodeAudioData(bytes))
      .then(buffer => samples.set(name, buffer))
      .catch(() => { /* use synthesized fallback */ });
  }

  const play: Play = (cue, point, level = 0.55) => {
    if (!hasRoom(voices.size, cue)) return;
    const variants = clips[cue as keyof typeof clips];
    const sample = variants?.[Math.floor(Math.random() * variants.length)];
    if (!sample || !samples.has(sample)) {
      if (!samples.has(cue)) samples.set(cue, synth(context, cue));
    }
    const source = context.createBufferSource();
    source.buffer = samples.get(sample) ?? samples.get(cue)!;
    source.playbackRate.value = 0.95 + Math.random() * 0.1;
    const gain = context.createGain();
    gain.gain.value = level;
    source.connect(gain);
    const pan = point && context.createPanner();
    if (pan && point) {
      pan.setPosition(point.x, point.y, point.z);
      pan.refDistance = 1.6;
      gain.connect(pan);
      pan.connect(master);
    } else gain.connect(master);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      gain.disconnect();
      pan?.disconnect();
    };
    source.start();
    voices.add(source);
  };
  return { master, play, stop() {
    for (const voice of voices) voice.stop();
    voices.clear();
  } };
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
