import * as THREE from 'three';
import { makeCanvasTexture } from './canvasLabels';

const drinks = [
  ['RUSH', 'CHERRY', '#bc2542'], ['TIDE', 'MINERAL', '#1262b4'],
  ['LEAF', 'GREEN TEA', '#008669'], ['ZEST', 'CITRUS', '#e97819'],
];

export function dressMachine(group: THREE.Group, geos: THREE.BufferGeometry[],
  mats: THREE.Material[], textures: THREE.Texture[]) {
  const box = new THREE.BoxGeometry();
  const silver = new THREE.MeshStandardMaterial({ color: 0xb2c1cc, metalness: 0.48, roughness: 0.34 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x131d28, roughness: 0.74 });
  const strips = new THREE.MeshStandardMaterial({ color: 0xe8faff, emissive: 0x92deff, emissiveIntensity: 1.3 });
  mats.push(silver, rubber, strips);
  geos.push(box);
  function bar(x: number, y: number, z: number, d: number, h: number, w: number, mat: THREE.Material) {
    const mesh = new THREE.Mesh(box, mat);
    mesh.scale.set(d, h, w);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  const powered: THREE.MeshStandardMaterial[] = [];
  function decal(x: number, y: number, z: number, w: number, h: number, map: THREE.Texture | null, active = false) {
    if (!map) return;
    if (!textures.includes(map)) textures.push(map);
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.32 });
    if (active) powered.push(mat);
    mat.alphaTest = 0.45;
    const geo = new THREE.PlaneGeometry(w, h);
    geos.push(geo);
    mats.push(mat);
    const label = new THREE.Mesh(geo, mat);
    label.rotation.y = -Math.PI / 2;
    label.position.set(x, y, z);
    group.add(label);
  }
  // Recessed retrieval flap and compressor grille.
  bar(-0.46, 0.17, -0.11, 0.035, 0.20, 0.68, rubber);
  bar(-0.48, 0.18, -0.11, 0.01, 0.136, 0.61, silver).rotation.z = -0.11;
  bar(-0.49, 0.24, -0.11, 0.012, 0.014, 0.61, rubber);
  for (let i = 0; i < 9; i++) bar(-0.456, 0.085 + i * 0.021, 0.37, 0.016, 0.012, 0.195, rubber);
  for (const side of [-1, 1]) {
    bar(-0.457, 1.05, side * 0.481, 0.02, 1.46, 0.022, silver);
    bar(-0.414, 1.05, side * 0.457, 0.015, 1.4, 0.011, strips);
  }
  for (let row = 0; row < 4; row++) {
    const y = 0.385 + row * 0.32;
    bar(-0.406, y, 0, 0.013, 0.03, 0.92, rubber);
    decal(-0.414, y, 0, 0.88, 0.03, makeCanvasTexture(1024, 40, c => {
      c.textAlign = 'center';
      c.font = 'bold 26px monospace';
      for (let i = 0; i < 6; i++) {
        c.fillStyle = '#f8fafc';
        c.fillRect(17 + 170 * i, 0, 136, 40);
        c.fillStyle = '#09223d';
        c.fillText('ABCD'[3 - row] + (i + 1) + '  1.50', 85 + 170 * i, 29);
      }
    }));
  }
  // Payment column with a recessed reader, keypad, return lever and lock.
  bar(-0.458, 1.02, 0.676, 0.03, 1.89, 0.227, silver);
  bar(-0.479, 1.25, 0.676, 0.02, 1.15, 0.2, rubber);
  decal(-0.492, 1.69, 0.676, 0.176, 0.119, makeCanvasTexture(384, 256, c => {
    c.fillStyle = '#092829'; c.fillRect(0, 0, 384, 256);
    c.fillStyle = '#8effe0'; c.font = 'bold 41px monospace';
    c.fillText('SELECT ITEM', 32, 78);
    c.font = 'bold 68px monospace'; c.fillText('1.50', 32, 181);
  }), true);
  bar(-0.501, 1.529, 0.676, 0.032, 0.083, 0.16, silver);
  bar(-0.52, 1.529, 0.676, 0.012, 0.017, 0.135, rubber);
  bar(-0.525, 1.548, 0.676, 0.006, 0.005, 0.128, strips);
  for (let i = 0; i < 12; i++) {
    bar(-0.495, 1.397 - Math.floor(i / 3) * 0.055, 0.622 + (i % 3) * 0.054, 0.022, 0.046, 0.046, silver);
  }
  decal(-0.507, 1.3145, 0.676, 0.162, 0.22, makeCanvasTexture(300, 400, c => {
    c.fillStyle = '#071623'; c.fillRect(0, 0, 300, 400);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i === 10 ? '#f58c78' : i === 11 ? '#68dfb5' : '#e4edf2';
      c.fillRect(100 * (i % 3) + 7, Math.floor(i / 3) * 100 + 7, 86, 86);
    }
    c.fillStyle = '#06121c'; c.font = 'bold 56px sans-serif'; c.textAlign = 'center';
    [...'ABCD123456×✓'].forEach((letter, i) => c.fillText(letter, 50 + 100 * (i % 3), 69 + 100 * Math.floor(i / 3)));
  }));
  bar(-0.497, 1.015, 0.676, 0.04, 0.19, 0.148, silver);
  bar(-0.52, 1.016, 0.676, 0.017, 0.155, 0.117, rubber);
  bar(-0.536, 0.82, 0.676, 0.095, 0.033, 0.14, silver);
  for (let i = 0; i < 6; i++) bar(-0.482, 0.19 + i * 0.023, 0.676, 0.02, 0.011, 0.16, rubber);
  decal(-0.531, 1.016, 0.676, 0.11, 0.14, makeCanvasTexture(220, 280, c => {
    c.fillStyle = '#172433'; c.fillRect(0, 0, 220, 280);
    c.strokeStyle = '#ccefff'; c.lineWidth = 9;
    for (const r of [20, 42, 64, 86]) {
      c.beginPath(); c.arc(60, 105, r, -0.8, 0.8); c.stroke();
    }
    c.fillStyle = '#ffffff'; c.font = 'bold 28px sans-serif';
    c.fillText('TAP CARD', 33, 247);
  }));
  // Fin stack and motors behind the stock, with vent banks on both side panels.
  const fan = makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#28384b'; c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = '#0b1320'; c.beginPath(); c.arc(0, 0, 122, 0, 2 * Math.PI); c.fill();
    for (let i = 0; i < 7; i++) {
      c.rotate(2 * Math.PI / 7); c.fillStyle = '#567287'; c.beginPath();
      c.moveTo(0, 0); c.quadraticCurveTo(6, -145, 66, -80); c.quadraticCurveTo(75, -53, 0, 0); c.fill();
    }
    c.strokeStyle = '#182533'; c.lineWidth = 5;
    for (const r of [24, 45, 66, 87, 108]) {
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    }
  });
  for (const z of [-0.22, 0.22]) decal(0.34, 1.73, z, 0.22, 0.22, fan);
  for (const side of [-1, 1]) {
    const z = side < 0 ? -0.551 : 0.801;
    const map = makeCanvasTexture(512, 1024, c => {
      c.fillStyle = '#154681'; c.fillRect(0, 0, 512, 1024);
      c.fillStyle = '#1664a1'; c.beginPath(); c.moveTo(0, 700);
      c.lineTo(512, 390); c.lineTo(512, 565); c.lineTo(0, 875); c.fill();
      c.fillStyle = '#bfeaff'; c.font = 'bold 24px monospace';
      c.fillText('REFRIGERATED    /    04°C', 45, 90);
      c.fillStyle = '#ffffff'; c.font = 'italic 900 94px sans-serif';
      c.fillText('COLD', 42, 280); c.fillText('DRINKS', 42, 378);
      for (let i = 0; i < 14; i++) {
        c.fillStyle = '#081a2f'; c.fillRect(62, 764 + 14 * i, 388, 9);
        c.fillStyle = '#6586a1'; c.fillRect(62, 764 + 14 * i, 388, 2);
      }
    });
    if (map) {
      textures.push(map);
      const enamel = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.16 });
      const sidePanel = new THREE.PlaneGeometry(0.82, 1.86);
      mats.push(enamel);
      geos.push(sidePanel);
      const panel = new THREE.Mesh(sidePanel, enamel);
      panel.position.set(0, 1, z);
      panel.rotation.y = side === 1 ? 0 : Math.PI;
      group.add(panel);
    }
  }
  // A thin, subdivided metal surround can buckle without changing the stock.
  const rails = [-1, 1].map(side => {
    const geo = new THREE.BoxGeometry(0.066, 1.46, 0.048, 2, 48, 2);
    geos.push(geo);
    const rail = new THREE.Mesh(geo, silver);
    rail.position.set(-0.462, 1.05, side * 0.518);
    group.add(rail);
    return rail;
  });
  const labels = drinks.map(([brand, flavor, color]) => {
    const map = makeCanvasTexture(512, 384, c => {
      c.fillStyle = color; c.fillRect(0, 0, 512, 384);
      c.fillStyle = '#ffffff42';
      for (let x = -512; x < 600; x += 64) {
        c.beginPath(); c.moveTo(x, 384); c.lineTo(x + 310, 0); c.lineTo(x + 341, 0); c.lineTo(x + 31, 384); c.fill();
      }
      c.textAlign = 'center';
      for (const x of [128, 384]) {
        c.fillStyle = '#ffffff'; c.font = 'italic 900 72px sans-serif';
        c.fillText(brand, x, 178, 216);
        c.font = 'bold 26px sans-serif'; c.fillText(flavor, x, 222);
        c.font = '20px monospace'; c.fillText('330 mL', x, 332);
      }
    });
    if (map) textures.push(map);
    const mat = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : color, map, emissiveMap: map,
      emissive: 0xffffff, emissiveIntensity: 0.34, metalness: 0.18, roughness: 0.35 });
    mats.push(mat);
    return mat;
  });
  const can = new THREE.CylinderGeometry(0.032, 0.032, 0.13, 28, 1, true);
  const lid = new THREE.CylinderGeometry(0.031, 0.031, 0.005, 24);
  const tab = new THREE.TorusGeometry(0.007, 0.002, 6, 12).rotateX(Math.PI / 2);
  geos.push(can, lid, tab);
  return {
    stock(item: THREE.Group, variant: number) {
      item.add(new THREE.Mesh(can, labels[variant % labels.length]));
      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(lid, silver);
        cap.position.y = side * 0.0675;
        item.add(cap);
      }
      const pull = new THREE.Mesh(tab, rubber);
      pull.scale.x = 1.45;
      pull.position.set(0.006, 0.071, 0);
      item.add(pull);
    },
    powerOff() {
      for (const mat of [strips, ...powered]) {
        mat.emissiveIntensity = 0;
        mat.color.setHex(0x181c20);
      }
    },
    crush(y: number) {
      for (const rail of rails) {
        const pos = rail.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const dy = rail.position.y + pos.getY(i) - THREE.MathUtils.clamp(y, 0.5, 1.6);
          const fold = Math.max(0, 1 - Math.abs(dy) / 0.25);
          pos.setX(i, pos.getX(i) + fold * (0.048 + 0.015 * Math.cos(58 * dy)));
          pos.setZ(i, pos.getZ(i) - Math.sign(rail.position.z) * fold * 0.065);
        }
        pos.needsUpdate = true;
        rail.geometry.computeVertexNormals();
      }
    },
  };
}
