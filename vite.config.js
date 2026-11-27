import { defineConfig } from 'vite';
import { cp, mkdir } from 'node:fs/promises';

// Supplier STEP originals stay in the repository and Blender master, not the web deployment.
export default defineConfig(({ command }) => ({
  publicDir: command === 'build' ? false : 'public',
  plugins: command === 'build' ? [{
    name: 'engineering-web-assets',
    async closeBundle() {
      await mkdir('dist/engineering', {recursive:true});
      await Promise.all([
        cp('public/engineering','dist/engineering',{recursive:true}),
        cp('public/favicon.svg','dist/favicon.svg'),
      ]);
    },
  }] : [],
}));
