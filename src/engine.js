import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Ensures `targetMesh` is NOT completely buried inside any blocker mesh.
 * Computes bounding boxes and pushes `targetMesh` outward along `preferredDir`
 * until it has a clear gap from every blocker box.
 */
export function ensureNotBuried(targetMesh, blockers, preferredDir = new THREE.Vector3(0, 0, -1), minGap = 0.22) {
  targetMesh.updateMatrixWorld(true);
  const dir = preferredDir.clone().normalize();
  if (dir.lengthSq() === 0) dir.set(0, 0, -1);

  for (let step = 0; step < 30; step++) {
    targetMesh.updateMatrixWorld(true);
    const tBox = new THREE.Box3().setFromObject(targetMesh);
    let intersecting = false;

    for (const blocker of blockers) {
      if (!blocker || blocker === targetMesh) continue;
      blocker.updateMatrixWorld(true);
      const bBox = new THREE.Box3().setFromObject(blocker).expandByScalar(minGap);
      if (tBox.intersectsBox(bBox)) {
        intersecting = true;
        break;
      }
    }

    if (!intersecting) return true;
    targetMesh.position.addScaledVector(dir, 0.25);
  }
  return false;
}

/**
 * Create a clean Three.js canvas texture with Arabic/numeric text.
 */
export function createTextTexture(text, options = {}) {
  const {
    width = 256,
    height = 128,
    bg = '#ffffff',
    color = '#1e293b',
    font = 'bold 58px Cairo, Tajawal, sans-serif',
    borderColor = null,
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);
  }

  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class GameEngine {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#eef6ff');
    this.scene.fog = new THREE.Fog('#eef6ff', 18, 42);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.camera.position.set(0, 4.2, 8.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI * 0.96; // Allow looking from underneath!

    // Lighting
    const hemi = new THREE.HemisphereLight('#ffffff', '#d9c5a0', 0.9);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight('#fff7e6', 1.15);
    dir.position.set(6, 10, 7);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 30;
    const s = 8;
    dir.shadow.camera.left = -s;
    dir.shadow.camera.right = s;
    dir.shadow.camera.top = s;
    dir.shadow.camera.bottom = -s;
    this.scene.add(dir);

    const rim = new THREE.DirectionalLight('#bae6fd', 0.45);
    rim.position.set(-6, 4, -6);
    this.scene.add(rim);

    // Level group
    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    // Raycasting & pointer interaction
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.dragTarget = null;
    this.dragOffset = new THREE.Vector3();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;
    this.lastDragX = 0;
    this.shakeScore = 0;
    this.lastShakeTime = 0;

    // Callbacks provided by active level
    this.activeHandlers = null;
    this.clock = new THREE.Clock();
    this.rafId = null;

    this._bindEvents();
    this._startLoop();
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      if (!this.activeHandlers) return;
      this._updatePointer(e);
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerDownTime = performance.now();
      this.lastDragX = e.clientX;

      const hit = this._raycastInteractables(this.activeHandlers.draggables || []);
      if (hit) {
        this.dragTarget = hit.object;
        this.controls.enabled = false;
        const normal = this.camera.getWorldDirection(new THREE.Vector3()).negate();
        if (this.dragTarget.userData.dragAxis === 'y') {
          normal.set(0, 0, 1);
        } else if (this.dragTarget.userData.dragPlane === 'xz') {
          normal.set(0, 1, 0);
        }
        this.dragPlane.setFromNormalAndCoplanarPoint(normal, hit.point);
        const intersect = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(this.dragPlane, intersect);
        this.dragOffset.copy(this.dragTarget.position).sub(intersect);
        this.activeHandlers.onDragStart?.(this.dragTarget);
      }
    };

    this._onPointerMove = (e) => {
      if (!this.dragTarget || !this.activeHandlers) return;
      this._updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const intersect = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.dragPlane, intersect)) {
        const nextPos = intersect.add(this.dragOffset);
        if (this.dragTarget.userData.lockY !== undefined) {
          nextPos.y = this.dragTarget.userData.lockY;
        }
        this.dragTarget.position.copy(nextPos);
        this.activeHandlers.onDragMove?.(this.dragTarget, nextPos);
      }

      // Detect rapid shake/wiggle on drag target
      const dx = e.clientX - this.lastDragX;
      const now = performance.now();
      if (Math.abs(dx) > 10 && now - this.lastShakeTime > 40) {
        this.shakeScore += Math.abs(dx);
        this.lastShakeTime = now;
        this.activeHandlers.onShake?.(this.dragTarget, this.shakeScore);
      }
      this.lastDragX = e.clientX;
    };

    this._onPointerUp = (e) => {
      if (!this.activeHandlers) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      const elapsed = performance.now() - this.pointerDownTime;

      if (this.dragTarget) {
        const released = this.dragTarget;
        this.dragTarget = null;
        this.controls.enabled = true;
        this.activeHandlers.onDragEnd?.(released);
        if (dist < 10 && elapsed < 350) {
          this.activeHandlers.onTap?.(released);
        }
      } else if (dist < 10 && elapsed < 350) {
        this._updatePointer(e);
        const hit = this._raycastInteractables(this.activeHandlers.clickables || []);
        if (hit) {
          this.activeHandlers.onTap?.(hit.object);
        }
      }
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  _updatePointer(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _raycastInteractables(objects) {
    if (!objects || !objects.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(objects, true);
    if (!hits.length) return null;
    // Walk up to find the registered root interactable object
    for (const h of hits) {
      let obj = h.object;
      while (obj) {
        if (objects.includes(obj)) {
          return { object: obj, point: h.point };
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  raycastFromClient(clientX, clientY, objects) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(p, this.camera);
    const hits = this.raycaster.intersectObjects(objects, true);
    if (!hits.length) return null;
    for (const h of hits) {
      let obj = h.object;
      while (obj) {
        if (objects.includes(obj)) return { object: obj, point: h.point };
        obj = obj.parent;
      }
    }
    return null;
  }

  clearLevel() {
    this.activeHandlers = null;
    this.dragTarget = null;
    this.shakeScore = 0;
    this.controls.enabled = true;

    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  resetCamera(pos = [0, 4.2, 8.5], target = [0, 0.8, 0]) {
    this.camera.position.set(pos[0], pos[1], pos[2]);
    this.controls.target.set(target[0], target[1], target[2]);
    this.controls.update();
  }

  addFloor(radius = 8, color = '#e5dcc5') {
    const geo = new THREE.CylinderGeometry(radius, radius + 0.25, 0.4, 48);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.02 });
    const floor = new THREE.Mesh(geo, mat);
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.levelGroup.add(floor);
    return floor;
  }

  _startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();
      this.controls.update();
      if (this.activeHandlers?.onUpdate) {
        this.activeHandlers.onUpdate(dt, elapsed);
      }
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
