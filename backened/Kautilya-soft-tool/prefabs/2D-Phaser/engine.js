/**
 * 2D Phaser prefab engine
 * ES Module (Vite) ready.
 *
 * Usage:
 *   import { init2D } from './engine.js';
 *   const game = init2D(document.getElementById('phaser-root'));
 *
 * Notes:
 * - Install phaser: `npm install phaser`
 */

import Phaser from 'phaser';

// Minimal scene that generates a simple texture and adds a physics-enabled bouncing sprite.
class PrefabScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PrefabScene' });
  }

  preload() {
    // No external assets required for this minimal prefab.
  }

  create() {
    const { width, height } = this.scale;

    // Create a small graphics texture and convert to texture named 'ball'
    const g = this.add.graphics();
    g.fillStyle(0xff7f50, 1);
    g.fillCircle(32, 32, 30);
    g.generateTexture('ball', 64, 64);
    g.destroy();

    // Physics-enabled ball
    const ball = this.physics.add.image(width / 2, height / 2, 'ball');
    ball.setBounce(1, 1);
    ball.setCollideWorldBounds(true);
    ball.setVelocity(200, -300);

    // Title text
    this.add.text(width / 2, 20, 'Phaser 3 Prefab', { font: '20px Arial', color: '#ffffff' }).setOrigin(0.5, 0);

    // Interactivity: clicking/tapping nudges the ball toward pointer
    this.input.on('pointerdown', (pointer) => {
      const vx = (pointer.x - ball.x) * 2;
      ball.setVelocity(vx, -400);
    });
  }

  update() {
    // Physics-driven animation; nothing required here for the minimal example.
  }
}

/**
 * Initialize a Phaser game attached to a container element.
 * @param {HTMLElement|string} containerElement - DOM element or selector to attach the game to.
 * @returns {Phaser.Game}
 */
export function init2D(containerElement) {
  const parent = typeof containerElement === 'string' ? document.querySelector(containerElement) : containerElement || document.body;
  if (!parent) throw new Error('init2D: container element not found');

  const width = parent.clientWidth || 800;
  const height = parent.clientHeight || 600;

  const config = {
    type: Phaser.AUTO,
    parent,
    width,
    height,
    backgroundColor: '#0f1724',
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 400 },
        debug: false,
      },
    },
    scene: [PrefabScene],
  };

  const game = new Phaser.Game(config);
  return game;
}
