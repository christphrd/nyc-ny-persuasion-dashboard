import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Project Pages URL: https://christphrd.github.io/nyc-ny-persuasion-dashboard/
  base: process.env.GITHUB_PAGES === 'true' ? '/nyc-ny-persuasion-dashboard/' : '/',
})
