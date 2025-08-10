/* main.js
 * Orchestrates preload, UI wiring, and game start/stop.
 */
import { preloadAll } from './assets-loader.js';
import Input from './input.js';
import { Game } from './game.js';

const preloadEl = document.getElementById('preload');
const progressBar = document.getElementById('progress');
const progressText = document.getElementById('progress-text');
const wrapper = document.getElementById('game-wrapper');
const canvas = document.getElementById('game');
const scoreEl = document.getElementById('score');
const highEl = document.getElementById('highscore');
const gameOverEl = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart');

let game = null;

preloadAll((fract) => {
  const pct = Math.round(fract * 100);
  progressBar.style.width = pct + '%';
  progressText.textContent = `Loading... ${pct}%`;
}).then(images => {
  preloadEl.classList.add('hidden');
  wrapper.classList.remove('hidden');
  Input.startListening();
  game = new Game(canvas, images, onGameOver);
  bindUI();
  startRound();
}).catch(err => {
  progressText.textContent = 'Error loading assets';
  console.error(err);
});

function bindUI() {
  highEl.textContent = localStorage.getItem('car-dodger-highscore') || '0';
  restartBtn.addEventListener('click', () => {
    gameOverEl.classList.add('hidden');
    startRound();
  });
  window.addEventListener('keydown', e => {
    if (e.key === ' ' && !game.running) startRound();
  });
}

function startRound() {
  game.reset();
  gameOverEl.classList.add('hidden');
  game.start();
  function uiLoop() {
    scoreEl.textContent = game.getScore();
    highEl.textContent = game.getHighscore();
    if (game.running) requestAnimationFrame(uiLoop);
  }
  requestAnimationFrame(uiLoop);
}

function onGameOver(finalScore) {
  game.setHighscoreIfNeeded();
  finalScoreEl.textContent = Math.floor(finalScore);
  scoreEl.textContent = game.getScore();
  highEl.textContent = game.getHighscore();
  gameOverEl.classList.remove('hidden');
  Input.stopListening();
  restartBtn.focus();
}
