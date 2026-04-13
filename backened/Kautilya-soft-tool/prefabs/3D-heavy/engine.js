/**
 * 3D Three.js prefab engine
 * ES Module (Vite) ready.
 *
 * Usage:
 *   import { init3D } from './engine.js';
 *   const engine = init3D(document.getElementById('three-root'));
 *   // later: engine.dispose();
 *
 * Notes:
 * - Install three: `npm install three`
 * - OrbitControls is imported from three/examples and included by default.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function init3D(containerElement) {
  // Accept either a selector string, a DOM element, or a canvas element.
  const container = typeof containerElement === 'string'
    ? document.querySelector(containerElement)
    : containerElement || document.body;
  if (!container) throw new Error('init3D: container element not found');

  const isCanvas = container instanceof HTMLCanvasElement;

  // Create renderer. If caller passed a <canvas>, use it; otherwise create and append renderer.domElement.
  const renderer = isCanvas
    ? new THREE.WebGLRenderer({ canvas: container, antialias: true, alpha: true })
    : new THREE.WebGLRenderer({ antialias: true, alpha: true });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  if (!isCanvas) {
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);
  }

  // Scene + Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111217);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  camera.position.set(3, 2, 5);

  // Lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);

  const directional = new THREE.DirectionalLight(0xffffff, 0.8);
  directional.position.set(5, 10, 7);
  directional.castShadow = true;
  scene.add(directional);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Placeholder rotating cube
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0x00b894 });
  const cube = new THREE.Mesh(geometry, material);
  cube.position.set(0, 0.5, 0);
  cube.castShadow = true;
  scene.add(cube);

  // Orbit controls for immediate interactivity
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.5, 0);

  // Responsive resize handling
  function onResize() {
    const w = isCanvas
      ? (container.clientWidth || container.width || window.innerWidth)
      : (container.clientWidth || window.innerWidth);
    const h = isCanvas
      ? (container.clientHeight || container.height || window.innerHeight)
      : (container.clientHeight || window.innerHeight);
    camera.aspect = Math.max(0.0001, w / h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', onResize, { passive: true });
  onResize();

  // Animation loop
  let rafId = null;
  function animate() {
    rafId = requestAnimationFrame(animate);
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.015;
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Dispose helper so caller can tear down the scene cleanly
  function dispose() {
    window.removeEventListener('resize', onResize);
    if (rafId) cancelAnimationFrame(rafId);
    controls.dispose();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    if (!isCanvas && renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  }

  // Return useful handles so consumers can extend or dispose the prefab.
  return {
    renderer,
    scene,
    camera,
    controls,
    dispose,
  };
}
