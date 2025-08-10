/* input.js
 * Handles keyboard and touch input.
 */
const Input = {
  left: false,
  right: false,
  startListening() {
    window.addEventListener('keydown', Input._onKeyDown);
    window.addEventListener('keyup', Input._onKeyUp);

    const l = document.getElementById('btn-left');
    const r = document.getElementById('btn-right');
    if (l && r) {
      l.addEventListener('touchstart', e => { e.preventDefault(); Input.left = true; });
      l.addEventListener('touchend', e => { e.preventDefault(); Input.left = false; });
      r.addEventListener('touchstart', e => { e.preventDefault(); Input.right = true; });
      r.addEventListener('touchend', e => { e.preventDefault(); Input.right = false; });
      l.addEventListener('mousedown', () => Input.left = true);
      l.addEventListener('mouseup', () => Input.left = false);
      r.addEventListener('mousedown', () => Input.right = true);
      r.addEventListener('mouseup', () => Input.right = false);
    }
  },
  stopListening() {
    window.removeEventListener('keydown', Input._onKeyDown);
    window.removeEventListener('keyup', Input._onKeyUp);
  },
  _onKeyDown(e) {
    if (e.key === 'ArrowLeft') Input.left = true;
    if (e.key === 'ArrowRight') Input.right = true;
  },
  _onKeyUp(e) {
    if (e.key === 'ArrowLeft') Input.left = false;
    if (e.key === 'ArrowRight') Input.right = false;
  }
};

export default Input;
