import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const FILM_LENGTH = 13;
const easing = (value) => {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

function buildInterchange(scene, compact) {
  const world = new THREE.Group();
  scene.add(world);
  const material = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const asphalt = material(0x39302b, 0.44, 0.22);
  const underside = material(0x4d3426, 0.54, 0.25);
  const plinth = material(0x281c16, 0.5, 0.32);
  const concrete = material(0x876b57);
  const stripe = glow(0xeed4a3);
  const copper = glow(0xe79148);
  const tail = glow(0xff744c);
  const head = glow(0xffecd1);
  const windowMaterial = material(0x342520, 0.18, 0.4);
  const warningMaterial = glow(0xff603d);
  const unit = new THREE.BoxGeometry();

  function box(parent, mat, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(unit, mat);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function road(points, width, elevation = false) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const vertices = [];
    const indices = [];
    const edges = [[], []];
    const samples = 112;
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
      if (i < samples) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const deck = new THREE.Mesh(geometry, asphalt);
    world.add(deck);

    for (const edge of edges) {
      const rail = new THREE.CatmullRomCurve3(edge);
      const beam = new THREE.Mesh(new THREE.TubeGeometry(rail, 96, elevation ? 0.21 : 0.12, 5, false), underside);
      beam.position.y = elevation ? -0.12 : -0.03;
      world.add(beam);
      world.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 96, 0.035, 4, false), copper));
    }

    const length = curve.getLength();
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
    world.add(markMesh);

    if (elevation) {
      for (const t of [0.13, 0.31, 0.5, 0.69, 0.87]) {
        const point = curve.getPointAt(t);
        const height = point.y + 0.18;
        box(world, concrete, 0.74, height, 0.74, point.x, height / 2 - 0.32, point.z);
        box(world, underside, 2.5, 0.28, 1.0, point.x, point.y - 0.37, point.z);
      }
    }
    return curve;
  }

  box(world, plinth, 67, 1.25, 48, 0, -0.99, 0);
  box(world, underside, 67.2, 0.13, 48.2, 0, -0.44, 0);
  box(world, plinth, 64, 0.35, 45, 0, -1.73, 0);
  const grid = new THREE.GridHelper(48, 24, 0x664b38, 0x4d382b);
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

  const buildingMats = [material(0x604330), material(0x49352b), material(0x32241e)];
  for (let i = 0; i < (compact ? 21 : 40); i++) {
    const x = -29 + (i % 10) * 6.1;
    const z = i < 20 ? 16 + Math.floor(i / 10) * 4 : -20 + Math.floor((i - 20) / 10) * 4.3;
    if ((x > -22 && x < -7 && z < -14) || (x > 5 && x < 23 && z > 14)) continue;
    const height = 0.55 + ((i * 13) % 7) * 0.37;
    box(world, buildingMats[i % 3], 2.4, height, 1.65, x, height / 2 - 0.36, z);
    if (!compact && i % 2 === 0) box(world, copper, 1.6, 0.07, 0.045, x, height - 0.62, z + 0.832);
  }

  const paint = [material(0xa24a30, 0.4), material(0xc0a18a, 0.38), material(0x674039, 0.44), material(0x45403a, 0.37)];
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
    group.add(brakes);
    world.add(group);
    return { group, brakes };
  }

  const parked = car(0);
  const queue = Array.from({ length: compact ? 5 : 7 }, (_, i) => car(i + 1));
  const moving = Array.from({ length: compact ? 7 : 12 }, (_, i) => ({
    ...car(i + 2),
    path: [avenue, flyover, ramp][i % 3],
    lane: i % 3 === 0 ? -1.58 : 0.65,
    cycle: i % 3 === 0 ? 16 : 19,
  }));
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 1.72, 48),
    new THREE.MeshBasicMaterial({ color: 0xff653b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  world.add(halo);
  const spill = new THREE.PointLight(0xff400e, 0, 12, 2);
  spill.position.set(3, 1.1, 9.0);
  world.add(spill);

  const position = new THREE.Vector3();
  const direction = new THREE.Vector3();
  return (time) => {
    const stopping = THREE.MathUtils.clamp((time - 1.7) / 2.25, 0, 1);
    const approach = -9.9 + Math.min(time, 1.7) * (9.4 / 1.7);
    const parkX = approach + 6.7 * (1 - (1 - stopping) ** 2);
    parked.group.position.set(parkX, 0.12, 8.68 + stopping * 0.45);
    parked.group.rotation.y = -Math.sin(stopping * Math.PI) * 0.12;
    parked.brakes.visible = time >= 2;
    const effect = easing((time - 3.75) / 1.2);
    halo.position.set(parkX, 0.15, parked.group.position.z);
    halo.material.opacity = effect * (0.40 + 0.19 * Math.sin(time * 3.4));
    halo.scale.setScalar(1 + 0.12 * Math.sin(time * 3.4));
    spill.intensity = effect * 19;

    queue.forEach(({ group, brakes }, index) => {
      const movingX = -12.4 - index * 4.25 + time * (3.65 + index * 0.09);
      const stopX = 2.55 - index * 3.64;
      group.position.set(Math.min(movingX, stopX), 0.12, 8.68);
      group.visible = group.position.x > -33;
      brakes.visible = movingX >= stopX - 1.25;
    });

    moving.forEach(({ group, brakes, path, lane, cycle }, index) => {
      const progress = (index * 0.163 + time / cycle) % 1;
      path.getPointAt(progress, position);
      path.getTangentAt(progress, direction);
      group.position.copy(position);
      group.position.x -= direction.z * lane;
      group.position.z += direction.x * lane;
      group.rotation.y = Math.atan2(-direction.z, direction.x);
      group.visible = progress > 0.025 && progress < 0.975;
      brakes.visible = false;
    });
  };
}

export default function InterchangeFilm({ playback, onStage, onStatus }) {
  const mount = useRef(null);
  const engine = useRef(null);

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
    scene.fog = new THREE.FogExp2(0x221710, 0.009);
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 190);
    const close = new THREE.Vector3(-13, 6.8, 19);
    const wide = new THREE.Vector3(34, 40, 48);
    const targetStart = new THREE.Vector3(1.6, 0.75, 7.5);
    const targetEnd = new THREE.Vector3(0, 0.2, 0);
    const target = new THREE.Vector3();
    const compact = window.matchMedia('(max-width: 760px)').matches;
    const moveTraffic = buildInterchange(scene, compact);
    scene.add(new THREE.HemisphereLight(0xffefdc, 0x56301f, 2.15));
    const key = new THREE.DirectionalLight(0xffc58e, 2.8);
    key.position.set(-20, 42, 17);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff7841, 1.5);
    rim.position.set(25, 12, -24);
    scene.add(rim);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.35 : 1.7));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);

    let elapsed = 0;
    let lastFrame = 0;
    let frame = 0;
    let stage = '';
    let playing = false;
    let run = 0;
    let contextLost = false;

    function draw() {
      if (contextLost) return;
      const reveal = easing((elapsed - 5.1) / 6.9);
      const drift = easing(elapsed / 5.1);
      target.lerpVectors(targetStart, targetEnd, reveal);
      camera.position.lerpVectors(close, wide, reveal);
      camera.position.x += drift * (1 - reveal) * 6;
      const portrait = Math.max(1, 1.08 / camera.aspect);
      camera.position.sub(target).multiplyScalar(portrait).add(target);
      camera.lookAt(target);
      moveTraffic(elapsed);
      renderer.render(scene, camera);
      const next = elapsed >= FILM_LENGTH ? 'end' : elapsed >= 6 ? 'reveal' : elapsed >= 2.4 ? 'queue' : 'flow';
      if (next !== stage) {
        stage = next;
        onStage(next);
      }
    }

    function tick(now) {
      elapsed = Math.min(FILM_LENGTH, elapsed + (lastFrame ? Math.min((now - lastFrame) / 1000, 0.065) : 0));
      lastFrame = now;
      draw();
      frame = playing && elapsed < FILM_LENGTH ? requestAnimationFrame(tick) : 0;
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
      cancelAnimationFrame(frame);
      onStatus('fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLoss);
    engine.current = {
      update(state) {
        if (contextLost) return;
        cancelAnimationFrame(frame);
        if (state.run !== run) elapsed = 0;
        run = state.run;
        if (state.mode === 'wide') elapsed = FILM_LENGTH;
        playing = state.mode === 'playing';
        lastFrame = 0;
        draw();
        if (playing && elapsed < FILM_LENGTH) frame = requestAnimationFrame(tick);
      },
    };
    resize();
    onStatus('ready');

    return () => {
      engine.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleLoss);
      const resources = new Set();
      scene.traverse((object) => {
        if (object.geometry) resources.add(object.geometry);
        if (Array.isArray(object.material)) object.material.forEach((item) => resources.add(item));
        else if (object.material) resources.add(object.material);
        if (object.isInstancedMesh) object.dispose();
      });
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onStage, onStatus]);

  useEffect(() => {
    engine.current?.update(playback);
  }, [playback]);

  return <div ref={mount} className="home-film-canvas" aria-hidden="true" />;
}
