import './styles/racex-brand.css';
import './styles/styles.css';
import './styles/showroom3d.css';
import { mountIndexShell } from './components/indexHtml.js';
import { createHeroGoldShaderScene } from './three/HeroGoldShaderScene.js';
import './three/showroom3d.js';

// 1. Render complete index.html DOM shell via JavaScript
mountIndexShell();

// 1b. Expose safe frontend-only API env vars to the classic app scripts
window.__ROYAL_ENV__ = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  apiFallbackBaseUrl: import.meta.env.VITE_API_FALLBACK_URL || 'http://localhost:4000/api/v1',
};

// 2. Register Three.js ShaderMaterial port of createHeroGoldRenderer
window.ROYAL_THREE = {
  createHeroGoldRenderer: createHeroGoldShaderScene,
};

// 3. Load converted storefront scripts sequentially in exact original dependency order
async function bootScripts() {
  const scripts = [
    '/app/config.js',
    '/app/api.js',
    '/app/products.js',
    '/app/store.js',
    '/app/main.js',
  ];
  for (const src of scripts) {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.body.appendChild(s);
    });
  }
}

bootScripts().catch((err) => {
  console.error('[ROYAL THREEJS BOOT ERROR]', err);
});
