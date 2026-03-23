import * as THREE from "three";
import { resolveOptions } from "../config/resolveOptions.js";
import { fillSphereTargets } from "../generators/sphere.js";
import { fillTextTargets } from "../generators/text.js";
import { getMorphStrength } from "../utils/getMorphStrength.js";

export class ParticleMorph {
  constructor(options = {}) {
    if (!options.container) {
      throw new Error("ParticleMorph requires a container element.");
    }

    this.options = resolveOptions(options);
    this.container = options.container;
    this.isTextMode = false;
    this.pointer = new THREE.Vector3(-1000, -1000, 0);
    this.lastTimestamp = null;

    this.textCanvas = document.createElement("canvas");
    this.textContext = this.textCanvas.getContext("2d", { willReadFrequently: true });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    this.camera.position.z = this.options.cameraZ;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: this.options.backgroundAlpha,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.appendChild(this.renderer.domElement);

    this.baseStartColor = new THREE.Color(this.options.colors.baseStart);
    this.baseEndColor = new THREE.Color(this.options.colors.baseEnd);
    this.hoverColor = new THREE.Color(this.options.colors.hover);
    this.tempColor = new THREE.Color();

    this.positions = new Float32Array(this.options.particleCount * 3);
    this.targets = new Float32Array(this.options.particleCount * 3);
    this.velocities = new Float32Array(this.options.particleCount * 3);
    this.colors = new Float32Array(this.options.particleCount * 3);
    this.baseColors = new Float32Array(this.options.particleCount * 3);

    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.PointsMaterial({
      size: this.options.pointSize,
      vertexColors: true,
      transparent: true,
      opacity: this.options.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.animate = this.animate.bind(this);

    this.seedParticles();

    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));

    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("resize", this.handleResize);

    this.handleResize();
    if (this.options.text) {
      this.setText(this.options.text);
    } else {
      this.setSphere();
    }
    this.frameId = requestAnimationFrame(this.animate);
  }

  seedParticles() {
    for (let i = 0; i < this.options.particleCount; i += 1) {
      const i3 = i * 3;
      const mix = Math.random();

      this.tempColor.copy(this.baseStartColor).lerp(this.baseEndColor, mix);

      this.positions[i3] = (Math.random() - 0.5) * 800;
      this.positions[i3 + 1] = (Math.random() - 0.5) * 800;
      this.positions[i3 + 2] = (Math.random() - 0.5) * 800;

      this.baseColors[i3] = this.tempColor.r;
      this.baseColors[i3 + 1] = this.tempColor.g;
      this.baseColors[i3 + 2] = this.tempColor.b;

      this.colors[i3] = this.tempColor.r;
      this.colors[i3 + 1] = this.tempColor.g;
      this.colors[i3 + 2] = this.tempColor.b;
    }
  }

  setSphere() {
    this.isTextMode = false;
    fillSphereTargets(this.targets, this.options.particleCount, this.options.sphereRadius);
  }

  setText(text) {
    const value = `${text ?? ""}`.trim();

    if (!value) {
      this.setSphere();
      return;
    }

    this.isTextMode = true;
    fillTextTargets({
      targets: this.targets,
      particleCount: this.options.particleCount,
      text: value,
      canvas: this.textCanvas,
      context: this.textContext,
      width: this.options.textCanvasWidth,
      height: this.options.textCanvasHeight,
      font: this.options.textFont,
      scale: this.options.textScale,
      jitter: this.options.pointJitter,
      fallbackRadius: this.options.sphereRadius,
    });
  }

  handlePointerMove(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const vector = new THREE.Vector3(x, y, 0.5);
    vector.unproject(this.camera);

    const direction = vector.sub(this.camera.position).normalize();
    const distance = -this.camera.position.z / direction.z;

    this.pointer.copy(this.camera.position).add(direction.multiplyScalar(distance));
  }

  handleResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate(timestamp) {
    const deltaMs = this.lastTimestamp === null ? 16.67 : Math.min(64, timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;

    const positionAttr = this.geometry.attributes.position;
    const colorAttr = this.geometry.attributes.color;
    const radius = this.isTextMode
      ? this.options.pointerRadiusText
      : this.options.pointerRadiusSphere;
    const morphStrength = getMorphStrength(deltaMs, this.options.morphDurationMs);

    for (let i = 0; i < this.options.particleCount; i += 1) {
      const i3 = i * 3;

      let tx = this.targets[i3];
      let ty = this.targets[i3 + 1];
      let tz = this.targets[i3 + 2];

      if (!this.isTextMode) {
        const angle = this.points.rotation.y;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const rx = tx * cos + tz * sin;
        const rz = -tx * sin + tz * cos;
        tx = rx;
        tz = rz;
      }

      const dx = positionAttr.array[i3] - this.pointer.x;
      const dy = positionAttr.array[i3 + 1] - this.pointer.y;
      const dz = positionAttr.array[i3 + 2] - this.pointer.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const dist = Math.sqrt(distSq);

      if (dist > 0 && dist < radius) {
        const force = (radius - dist) / radius;
        this.velocities[i3] += (dx / dist) * force * this.options.pointerForce;
        this.velocities[i3 + 1] += (dy / dist) * force * this.options.pointerForce;
        this.velocities[i3 + 2] += (dz / dist) * force * this.options.pointerForce;

        colorAttr.array[i3] += (this.hoverColor.r - colorAttr.array[i3]) * 0.15;
        colorAttr.array[i3 + 1] += (this.hoverColor.g - colorAttr.array[i3 + 1]) * 0.15;
        colorAttr.array[i3 + 2] += (this.hoverColor.b - colorAttr.array[i3 + 2]) * 0.15;
      } else {
        colorAttr.array[i3] += (this.baseColors[i3] - colorAttr.array[i3]) * 0.05;
        colorAttr.array[i3 + 1] += (this.baseColors[i3 + 1] - colorAttr.array[i3 + 1]) * 0.05;
        colorAttr.array[i3 + 2] += (this.baseColors[i3 + 2] - colorAttr.array[i3 + 2]) * 0.05;
      }

      this.velocities[i3] *= this.options.friction;
      this.velocities[i3 + 1] *= this.options.friction;
      this.velocities[i3 + 2] *= this.options.friction;

      positionAttr.array[i3] += this.velocities[i3];
      positionAttr.array[i3 + 1] += this.velocities[i3 + 1];
      positionAttr.array[i3 + 2] += this.velocities[i3 + 2];

      positionAttr.array[i3] += (tx - positionAttr.array[i3]) * morphStrength;
      positionAttr.array[i3 + 1] += (ty - positionAttr.array[i3 + 1]) * morphStrength;
      positionAttr.array[i3 + 2] += (tz - positionAttr.array[i3 + 2]) * morphStrength;
    }

    positionAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;

    if (this.isTextMode) {
      this.points.rotation.y *= 0.95;
    } else {
      this.points.rotation.y += this.options.autoRotateSpeed;
    }

    this.renderer.render(this.scene, this.camera);
    this.frameId = requestAnimationFrame(this.animate);
  }

  destroy() {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("resize", this.handleResize);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
