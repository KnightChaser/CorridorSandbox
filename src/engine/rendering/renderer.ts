import * as THREE from 'three';
import { QUALITY_SETTINGS, type QualityPreset } from './quality';

export interface RendererHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  render: (overlay?: THREE.Scene) => void;
  dispose: () => void;
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  quality: QualityPreset = 'medium',
): RendererHandle {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) {
    throw new Error(
      'WebGL 2 context is unavailable. Enable hardware acceleration or use a WebGL 2 capable browser.',
    );
  }

  const qualityCfg = QUALITY_SETTINGS[quality];
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityCfg.maxPixelRatio));
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = qualityCfg.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1015);

  const width = Math.max(canvas.clientWidth || window.innerWidth, 1);
  const height = Math.max(canvas.clientHeight || window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 100);
  camera.position.set(0, 1.6, 10);

  const overlayCamera = new THREE.PerspectiveCamera(70, camera.aspect, 0.01, 3);
  const handleResize = (): void => {
    const nextWidth = Math.max(canvas.clientWidth || window.innerWidth, 1);
    const nextHeight = Math.max(canvas.clientHeight || window.innerHeight, 1);
    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(nextWidth, nextHeight, false);
  };

  handleResize();
  window.addEventListener('resize', handleResize);

  return {
    renderer,
    scene,
    camera,
    render: (overlay) => {
      renderer.info.reset();
      renderer.render(scene, camera);
      if (!overlay) return;
      overlay.userData.aspect = camera.aspect;
      overlayCamera.aspect = camera.aspect;
      overlayCamera.updateProjectionMatrix();
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(overlay, overlayCamera);
      renderer.autoClear = true;
    },
    dispose: () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    },
  };
}
