import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sceneState, smooth } from './interchangeTimeline';

function makeAsphaltGrain() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const pixels = context.createImageData(128, 128);
  let seed = 571;
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const shade = 125 + (seed >>> 25);
    pixels.data[offset] = shade;
    pixels.data[offset + 1] = shade;
    pixels.data[offset + 2] = shade;
    pixels.data[offset + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  const grain = new THREE.CanvasTexture(canvas);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;
  return grain;
}

function buildInterchange(scene, compact) {
  const world = new THREE.Group();
  scene.add(world);
  const material = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const asphalt = material(0x393130, 0.83, 0.12);
  asphalt.bumpMap = makeAsphaltGrain();
  asphalt.bumpScale = 0.12;
  const underside = material(0x84715e, 0.30, 0.72);
  const plinth = material(0x332827, 0.34, 0.39);
  const concrete = material(0xb7a18d, 0.58, 0.15);
  const stripe = glow(0xf6e4d4);
  const edgeGlow = glow(0xffd3a1);
  const tail = glow(0xff807e);
  const head = glow(0xffeee4);
  const windowMaterial = material(0x32212b, 0.18, 0.4);
  const warningMaterial = glow(0xff4c73);
  const unit = new THREE.BoxGeometry();

  function box(parent, mat, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(unit, mat);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function road(points, width, elevation = false) {
    const layer = new THREE.Group();
    world.add(layer);
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const vertices = [];
    const uvs = [];
    const indices = [];
    const edges = [[], []];
    const samples = 112;
    const length = curve.getLength();
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const left = point.clone().addScaledVector(normal, -width / 2);
      const right = point.clone().addScaledVector(normal, width / 2);
      edges[0].push(left.clone().add(new THREE.Vector3(0, 0.09, 0)));
      edges[1].push(right.clone().add(new THREE.Vector3(0, 0.09, 0)));
      vertices.push(...left.toArray(), ...right.toArray());
      uvs.push(0, t * length / width, 1, t * length / width);
      if (i < samples) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const deck = new THREE.Mesh(geometry, asphalt);
    layer.add(deck);

    if (elevation) {
      const thickness = 0.55;
      const shellVertices = [...vertices];
      for (let i = 0; i < vertices.length; i += 3) {
        shellVertices.push(vertices[i], vertices[i + 1] - thickness, vertices[i + 2]);
      }
      const offset = vertices.length / 3;
      const shellIndices = [];
      for (let i = 0; i < indices.length; i += 3) {
        shellIndices.push(indices[i] + offset, indices[i + 2] + offset, indices[i + 1] + offset);
      }
      for (let i = 0; i < samples * 2; i += 2) {
        shellIndices.push(i, i + 2, i + offset, i + 2, i + offset + 2, i + offset);
        shellIndices.push(i + 1, i + offset + 1, i + 3, i + 3, i + offset + 1, i + offset + 3);
      }
      shellIndices.push(0, offset, 1, 1, offset, offset + 1);
      shellIndices.push(offset - 2, offset - 1, 2 * offset - 2, offset - 1, 2 * offset - 1, 2 * offset - 2);
      const shell = new THREE.BufferGeometry();
      shell.setAttribute('position', new THREE.Float32BufferAttribute(shellVertices, 3));
      shell.setIndex(shellIndices);
      shell.computeVertexNormals();
      const shellMaterial = underside.clone();
      shellMaterial.side = THREE.DoubleSide;
      layer.add(new THREE.Mesh(shell, shellMaterial));
    }

    for (const edge of edges) {
      const rail = new THREE.CatmullRomCurve3(edge);
      const beam = new THREE.Mesh(new THREE.TubeGeometry(rail, 96, elevation ? 0.21 : 0.12, 5, false), underside);
      beam.position.y = elevation ? -0.12 : -0.03;
      layer.add(beam);
      layer.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 96, 0.055, 4, false), edgeGlow));
    }

    const marks = Math.floor(length / 2.9);
    const markMesh = new THREE.InstancedMesh(unit, stripe, marks);
    const mark = new THREE.Object3D();
    for (let i = 0; i < marks; i++) {
      const t = (i + 0.5) / marks;
      mark.position.copy(curve.getPointAt(t));
      mark.position.y += 0.018;
      const tangent = curve.getTangentAt(t);
      mark.rotation.y = Math.atan2(-tangent.z, tangent.x);
      mark.scale.set(0.94, 0.035, 0.075);
      mark.updateMatrix();
      markMesh.setMatrixAt(i, mark.matrix);
    }
    layer.add(markMesh);

    if (elevation) {
      for (const t of [0.13, 0.31, 0.5, 0.69, 0.87]) {
        const point = curve.getPointAt(t);
        const height = point.y + 0.18;
        box(layer, concrete, 0.74, height, 0.74, point.x, height / 2 - 0.32, point.z);
        box(layer, underside, 2.5, 0.28, 1.0, point.x, point.y - 0.37, point.z);
      }
    }
    return { curve, layer };
  }

  box(world, plinth, 67, 1.25, 48, 0, -0.99, 0);
  box(world, underside, 67.2, 0.13, 48.2, 0, -0.44, 0);
  box(world, plinth, 64, 0.35, 45, 0, -1.73, 0);
  box(world, underside, 60, 0.10, 0.13, 0, -1.0, 24.04);
  box(world, underside, 0.13, 0.10, 42, 33.56, -1.0, 0);
  const grid = new THREE.GridHelper(48, 24, 0x8c5a6b, 0x654553);
  grid.scale.x = 1.38;
  grid.position.y = -0.34;
  world.add(grid);

  const avenue = road([[-32, 0.12, 7], [-14, 0.12, 7], [4, 0.12, 7], [18, 0.12, 7], [32, 0.12, 7]], 7);
  const flyover = road([[-17, 0.4, -22], [-11, 3.3, -17], [-3, 5.6, -10], [2, 6.2, 0], [4, 6.2, 9], [9, 4.8, 16], [20, 2.2, 23]], 4.6, true);
  const ramp = road([[-31, 0.3, -13], [-19, 1.3, -13], [-6, 2.6, -10], [7, 3.0, -8], [15, 2.5, -3], [16, 1.3, 5], [22, 0.24, 11], [32, 0.24, 13]], 3.3, true);

  for (let x = -26; x <= 28; x += 9) {
    for (const z of [2.8, 11.1]) {
      box(world, concrete, 0.12, 2.65, 0.12, x, 1.2, z);
      box(world, underside, 0.13, 0.12, 1.0, x, 2.49, z + (z > 7 ? -0.4 : 0.4));
      box(world, head, 0.19, 0.06, 0.4, x, 2.40, z + (z > 7 ? -0.83 : 0.83));
    }
  }

  const signalX = 9.4;
  box(world, underside, 0.3, 4.0, 0.3, signalX, 1.82, 11.25);
  box(world, underside, 0.28, 0.22, 4.8, signalX, 3.72, 8.9);
  box(world, plinth, 0.76, 0.72, 0.47, signalX, 3.36, 7.48);
  const signalFace = box(world, head, 0.06, 0.19, 0.23, signalX - 0.41, 3.45, 7.48);

  const buildingMats = [material(0x67504d), material(0x4f4143), material(0x42353a)];
  const windowTransforms = [];
  for (let i = 0; i < (compact ? 21 : 40); i++) {
    const x = -29 + (i % 10) * 6.1;
    const z = i < 20 ? 16 + Math.floor(i / 10) * 4 : -20 + Math.floor((i - 20) / 10) * 4.3;
    if ((x > -22 && x < -7 && z < -14) || (x > 5 && x < 23 && z > 14)) continue;
    const height = 0.55 + ((i * 13) % 7) * 0.37;
    box(world, buildingMats[i % 3], 2.4, height, 1.65, x, height / 2 - 0.36, z);
    for (let level = 0; level < Math.floor(height / 0.46); level++) {
      for (const offset of [-0.62, 0, 0.62]) {
        if ((level + i) % 3 !== 0) windowTransforms.push([x + offset, level * 0.46, z + 0.832]);
      }
    }
  }
  const windows = new THREE.InstancedMesh(unit, glow(0xc79279), windowTransforms.length);
  const windowTransform = new THREE.Object3D();
  windowTransform.scale.set(0.26, 0.12, 0.04);
  windowTransforms.forEach(([x, y, z], index) => {
    windowTransform.position.set(x, y, z);
    windowTransform.updateMatrix();
    windows.setMatrixAt(index, windowTransform.matrix);
  });
  world.add(windows);

  const markings = new THREE.InstancedMesh(unit, stripe, 18);
  const crossing = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    crossing.position.set(i < 9 ? -22 : 23, 0.145, 4.2 + (i % 9) * 0.68);
    crossing.scale.set(0.85, 0.026, 0.32);
    crossing.updateMatrix();
    markings.setMatrixAt(i, crossing.matrix);
  }
  world.add(markings);

  const paint = [material(0xc84768, 0.4), material(0xe0bcb8, 0.38), material(0x835763, 0.44), material(0x4a3944, 0.37)];
  const rubber = material(0x1a171a);
  function car(index) {
    const group = new THREE.Group();
    box(group, paint[index % paint.length], 2.22, 0.44, 1.12, 0, 0.38, 0);
    box(group, windowMaterial, 0.98, 0.34, 0.92, -0.08, 0.7, 0);
    box(group, paint[index % paint.length], 0.69, 0.055, 0.77, -0.11, 0.89, 0);
    const brakes = new THREE.Group();
    for (const z of [-0.38, 0.38]) {
      box(group, head, 0.05, 0.10, 0.18, 1.12, 0.45, z);
      box(group, tail, 0.06, 0.11, 0.20, -1.12, 0.44, z);
      box(brakes, warningMaterial, 0.075, 0.16, 0.29, -1.14, 0.44, z);
    }
    if (!compact) {
      for (const x of [-0.73, 0.73]) {
        for (const z of [-0.51, 0.51]) box(group, rubber, 0.40, 0.36, 0.14, x, 0.22, z);
      }
    }
    group.add(brakes);
    world.add(group);
    return { group, brakes };
  }

  const parked = car(0);
  const queue = Array.from({ length: compact ? 5 : 7 }, (_, i) => car(i + 1));
  const moving = Array.from({ length: compact ? 7 : 12 }, (_, i) => ({
    ...car(i + 2),
    road: [avenue, flyover, ramp][i % 3],
    lane: i % 3 === 0 ? -1.58 : 0.65,
    cycle: i % 3 === 0 ? 16 : 19,
  }));
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.65, 1.82, 48),
    new THREE.MeshBasicMaterial({ color: 0xff7597, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  world.add(halo);
  const spill = new THREE.PointLight(0xff395f, 0, 14, 2);
  spill.position.set(3, 1.1, 9.0);
  world.add(spill);

  const position = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const queueDeck = box(world, new THREE.MeshBasicMaterial({
    color: 0xde3968, transparent: true, opacity: 0, depthWrite: false,
  }), 1, 0.02, 2.05, 0, 0.15, 8.6);
  queueDeck.visible = false;
  return (time) => {
    const { spread, pressure } = sceneState(time);
    flyover.layer.position.set(-2.4 * spread, 11.2 * spread, -1.8 * spread);
    ramp.layer.position.set(3.2 * spread, 5.1 * spread, -3 * spread);
    const trafficTime = Math.max(0, time - 7.2);
    const stopping = THREE.MathUtils.clamp((trafficTime - 1.7) / 2.25, 0, 1);
    const approach = -9.9 + Math.min(trafficTime, 1.7) * (9.4 / 1.7);
    const parkX = approach + 6.7 * (1 - (1 - stopping) ** 2);
    parked.group.position.set(parkX, 0.12, 8.68 + stopping * 0.45);
    parked.group.rotation.y = -Math.sin(stopping * Math.PI) * 0.12;
    parked.brakes.visible = trafficTime >= 2;
    const effect = smooth(10.1, 11.9, time);
    signalFace.material = time >= 11.4 ? warningMaterial : head;
    halo.position.set(parkX, 0.15, parked.group.position.z);
    halo.material.opacity = effect * (0.40 + 0.19 * Math.sin(time * 3.4));
    halo.scale.setScalar(1 + 0.12 * Math.sin(time * 3.4));
    spill.intensity = effect * 19;
    const length = 2 + pressure * (queue.length * 3.64 + 2);
    queueDeck.scale.x = length;
    queueDeck.position.x = parkX - length / 2;
    queueDeck.material.opacity = pressure * 0.37;
    queueDeck.visible = pressure > 0;

    queue.forEach(({ group, brakes }, index) => {
      const movingX = -12.4 - index * 4.25 + trafficTime * (3.65 + index * 0.09);
      const stopX = 2.55 - index * 3.64;
      group.position.set(Math.min(movingX, stopX), 0.12, 8.68);
      group.visible = group.position.x > -33;
      brakes.visible = movingX >= stopX - 1.25;
    });

    moving.forEach(({ group, brakes, road, lane, cycle }, index) => {
      const progress = (index * 0.163 + time / cycle) % 1;
      road.curve.getPointAt(progress, position);
      road.curve.getTangentAt(progress, direction);
      group.position.copy(position).add(road.layer.position);
      group.position.x -= direction.z * lane;
      group.position.z += direction.x * lane;
      group.rotation.y = Math.atan2(-direction.z, direction.x);
      group.visible = progress > 0.025 && progress < 0.975;
      brakes.visible = false;
    });
  };
}

export default function InterchangeFilm({ onRenderer, onStatus }) {
  const mount = useRef(null);

  useEffect(() => {
    const host = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      onStatus('fallback');
      return undefined;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x221713, 0.005);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 260);
    const opening = new THREE.Vector3(45, 8.5, 41);
    const overhead = new THREE.Vector3(41, 39, 55);
    const closing = new THREE.Vector3(24, 53, 54);
    const close = new THREE.Vector3(-13, 8.6, 25);
    const detail = new THREE.Vector3(0.3, 0.85, 7.5);
    const target = new THREE.Vector3();
    const vertical = new THREE.Vector3(0, 1, 0);
    const compact = window.matchMedia('(max-width: 760px)').matches;
    const studio = new RoomEnvironment();
    const probe = new THREE.PMREMGenerator(renderer);
    let reflections;
    try {
      reflections = probe.fromScene(studio, 0.045);
      scene.environment = reflections.texture;
      scene.environmentIntensity = 0.66;
    } catch {
      // Direct lights still render the model on devices without a usable reflection target.
    } finally {
      studio.dispose();
      probe.dispose();
    }
    const moveTraffic = buildInterchange(scene, compact);
    scene.add(new THREE.HemisphereLight(0xffece4, 0x3c2625, 0.95));
    const key = new THREE.DirectionalLight(0xffdfbb, 2.35);
    key.position.set(-33, 18, 21);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xe5a48d, 2.0);
    rim.position.set(25, 12, -24);
    scene.add(rim);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.35 : 1.7));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);

    let elapsed = 0;
    let orbit = 0;
    let contextLost = false;

    function draw(time = elapsed, rotation = orbit) {
      elapsed = time;
      orbit = rotation;
      if (contextLost) return;
      const motion = sceneState(elapsed);
      target.set(0, 2.1 + motion.spread * 5.1, 0).lerp(detail, motion.close);
      camera.position.copy(opening).lerp(overhead, motion.ascent).lerp(closing, motion.reveal).lerp(close, motion.close);
      camera.position.x -= motion.spread * 8;
      camera.position.z += motion.spread * 4;
      const framing = camera.aspect >= 1.6 ? 0.86 + 0.14 * motion.close : Math.max(1, 1.08 / camera.aspect);
      camera.position.sub(target).multiplyScalar(framing).applyAxisAngle(vertical, orbit).add(target);
      camera.lookAt(target);
      key.position.x = -33 + motion.ascent * 29 + motion.reveal * 19;
      key.position.y = 18 + motion.spread * 8;
      moveTraffic(elapsed);
      renderer.render(scene, camera);
    }

    function resize() {
      const { clientWidth, clientHeight } = host;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      draw();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const handleLoss = () => {
      contextLost = true;
      onStatus('fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLoss);
    resize();
    onRenderer(draw);
    onStatus('ready');

    return () => {
      onRenderer(null);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleLoss);
      const resources = new Set();
      scene.traverse((object) => {
        if (object.geometry) resources.add(object.geometry);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const item of materials) {
          if (!item) continue;
          if (item.bumpMap) resources.add(item.bumpMap);
          resources.add(item);
        }
        if (object.isInstancedMesh) object.dispose();
      });
      resources.forEach((resource) => resource.dispose());
      reflections?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onRenderer, onStatus]);

  return <div ref={mount} className="home-film-canvas" aria-hidden="true" />;
}
