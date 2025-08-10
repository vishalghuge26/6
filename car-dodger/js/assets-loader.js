/* assets-loader.js
 * Preloads image assets and reports progress.
 */
export const ASSETS = {
  images: {
    player: 'https://opengameart.org/sites/default/files/car1.png',
    enemy1: 'https://opengameart.org/sites/default/files/car2.png',
    enemy2: 'https://opengameart.org/sites/default/files/car3.png',
    road:   'https://opengameart.org/sites/default/files/background-1_2.png',
    tree:   'https://opengameart.org/sites/default/files/Pine%20tree_2.png'
  }
};

export function preloadAll(onProgress){
  const keys = Object.keys(ASSETS.images);
  const total = keys.length;
  let count = 0;
  const loaded = {};

  return new Promise((resolve, reject)=>{
    keys.forEach(k=>{
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = ASSETS.images[k];
      img.onload = () => {
        loaded[k] = img;
        count++;
        onProgress && onProgress(count / total, k);
        if(count === total) resolve(loaded);
      };
      img.onerror = (e) => reject(new Error('Failed to load ' + ASSETS.images[k]));
    });
  });
}
