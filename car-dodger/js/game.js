/* game.js
 * Core game logic. Adjustable constants below.
 */
import Input from './input.js';

const STORAGE_KEY = 'car-dodger-highscore';
const BASE_SPEED = 240; // px/sec
const SPAWN_INTERVAL_MIN = 0.8;
const SPAWN_INTERVAL_MAX = 1.2;
const SPEED_SCALE_PER_SCORE = 0.012;

function easeOutQuad(t) { return 1 - (1 - t) * (1 - t); }
function tween(fromX, toX, t) { return fromX + (toX - fromX) * easeOutQuad(t); }

export class Game {
  constructor(canvas, images, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = images;
    this.onGameOver = onGameOver;
    this.reset();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  reset() {
    this.running = false;
    this.score = 0;
    this.highscore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
    this.roadOffset = 0;
    this.roadSpeed = BASE_SPEED;
    this.entities = [];
    this.spawnTimer = this.randomSpawn();
    this.lastTime = null;

    this.player = {
      lane: 1,
      x: 0, y: 0, width: 48, height: 96,
      targetX: 0, tweenT: 1, tweenDuration: 0.16
    };
  }
  randomSpawn() { return this.randRange(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_MAX); }
  start() { this.running = true; this.lastTime = performance.now(); requestAnimationFrame(ts => this.frame(ts)); }
  stop() { this.running = false; }
  randRange(a, b) { return a + Math.random() * (b - a); }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.roadWidth = Math.min(520, Math.floor(w * 0.7));
    this.sideWidth = (w - this.roadWidth) / 2;
    this.laneWidth = this.roadWidth / 4;
    this.laneXs = [];
    for (let i = 0; i < 4; i++) {
      this.laneXs.push(this.sideWidth + (i + 0.5) * this.laneWidth);
    }
    this.player.y = h - Math.max(120, h * 0.16);
    this.player.width = Math.min(72, this.laneWidth * 0.7);
    this.player.height = this.player.width * 1.8;
    this.player.x = this.laneXs[this.player.lane] - this.player.width / 2;
    this.player.targetX = this.player.x;
    this.player.tweenT = 1;
  }
  update(dt, input) {
    this.roadSpeed = BASE_SPEED * (1 + this.score * SPEED_SCALE_PER_SCORE);
    this.roadOffset = (this.roadOffset + this.roadSpeed * dt) % this.images.road.height;
    if (input.left) this.tryMovePlayer(-1);
    if (input.right) this.tryMovePlayer(+1);
    if (this.player.tweenT < 1) {
      this.player.tweenT += dt / this.player.tweenDuration;
      if (this.player.tweenT > 1) this.player.tweenT = 1;
      this.player.x = tween(this.player.fromX, this.player.targetX, this.player.tweenT);
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.randomSpawn() / (1 + this.score * 0.02);
      Math.random() < 0.12 ? this.spawnCoin() : this.spawnEnemy();
    }
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.y += e.speed * dt;
      if (e.y - e.h > this.canvas.height + 50) { this.entities.splice(i, 1); continue; }
      if (e.type === 'enemy' && this.checkCollision(e, this.player)) {
        this.running = false;
        this.onGameOver && this.onGameOver(this.score);
        return;
      }
      if (e.type === 'coin' && this.checkCollision(e, this.player)) {
        this.score += 5;
        this.entities.splice(i, 1);
      }
    }
    this.score += dt * 0.7 * (1 + this.score * 0.01);
  }
  tryMovePlayer(dir) {
    const newLane = this.player.lane + dir;
    if (newLane < 0 || newLane > 3) return;
    if (this.player.tweenT < 1) return;
    this.player.lane = newLane;
    this.player.fromX = this.player.x;
    this.player.targetX = this.laneXs[newLane] - this.player.width / 2;
    this.player.tweenT = 0;
  }
  spawnEnemy() {
    const lane = Math.floor(Math.random() * 4);
    const img = Math.random() < 0.5 ? this.images.enemy1 : this.images.enemy2;
    const w = this.player.width, h = this.player.height;
    const x = this.laneXs[lane] - w / 2;
    const y = -h - Math.random() * 120;
    const speed = this.roadSpeed * (0.95 + Math.random() * 0.3);
    this.entities.push({ type: 'enemy', x, y, w, h, speed, img });
  }
  spawnCoin() {
    const lane = Math.floor(Math.random() * 4);
    const size = Math.min(34, this.laneWidth * 0.45);
    const x = this.laneXs[lane] - size / 2;
    const y = -size - Math.random() * 80;
    const speed = this.roadSpeed * (0.9 + Math.random() * 0.2);
    this.entities.push({ type: 'coin', x, y, w: size, h: size, speed });
  }
  checkCollision(a, player) {
    const playerRect = {
      x: this.player.x,
      y: this.player.y - this.player.height * 0.9,
      w: this.player.width,
      h: this.player.height
    };
    return !(playerRect.x + playerRect.w < a.x ||
             playerRect.x > a.x + a.w ||
             playerRect.y + playerRect.h < a.y ||
             playerRect.y > a.y + a.h);
  }
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width / (window.devicePixelRatio || 1);
    const h = this.canvas.height / (window.devicePixelRatio || 1);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#6db36b';
    ctx.fillRect(0, 0, w, h);

    const roadImg = this.images.road;
    const scale = this.roadWidth / roadImg.width;
    const imgH = roadImg.height * scale;
    const sx = (w - this.roadWidth) / 2;
    for (let y = -imgH + (this.roadOffset * scale % imgH); y < h + imgH; y += imgH) {
      ctx.drawImage(roadImg, 0, 0, roadImg.width, roadImg.height, sx, y, this.roadWidth, imgH);
    }

    const tree = this.images.tree;
    const treeScale = Math.min(0.14 * this.sideWidth / 100, 0.9);
    const treeW = tree.width * treeScale;
    const treeH = tree.height * treeScale;
    const treeSpacing = treeH * 1.3;
    const leftX = 8, rightX = w - treeW - 8;
    const treeOffset = (this.roadOffset * 0.45) % treeSpacing;
    for (let y = -treeSpacing + treeOffset; y < h + treeSpacing; y += treeSpacing) {
      ctx.drawImage(tree, leftX, y, treeW, treeH);
      ctx.drawImage(tree, rightX, y + 30, treeW * 0.9, treeH * 0.9);
    }

    for (const e of this.entities) {
      if (e.type === 'enemy') {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath();
        ctx.ellipse(e.x + e.w / 2, e.y + e.h - 6, e.w * 0.46, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(e.img, e.x, e.y, e.w, e.h);
        ctx.restore();
      } else if (e.type === 'coin') {
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2, r = e.w / 2;
        ctx.save();
        ctx.beginPath(); ctx.fillStyle = '#f7d050'; ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath();
        ctx.ellipse(cx - r * 0.2, cy - r * 0.2, r * 0.35, r * 0.55, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath();
    ctx.ellipse(this.player.x + this.player.width / 2, this.player.y + this.player.height - 6, this.player.width * 0.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const pimg = this.images.player;
    ctx.drawImage(pimg, this.player.x, this.player.y - this.player.height * 0.9, this.player.width, this.player.height);
  }
  frame(ts) {
    if (!this.running) return;
    if (!this.lastTime) this.lastTime = ts;
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;

    this.update(dt, { left: Input.left, right: Input.right });
    this.draw();
    requestAnimationFrame(t => this.frame(t));
  }
  getScore() { return Math.floor(this.score); }
  getHighscore() { return this.highscore; }
  setHighscoreIfNeeded() {
    const s = Math.floor(this.score);
    if (s > this.highscore) {
      this.highscore = s;
      localStorage.setItem(STORAGE_KEY, String(this.highscore));
    }
  }
}
