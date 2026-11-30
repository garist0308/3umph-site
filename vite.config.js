import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// На GitHub Pages сайт отдаётся из подпапки с именем репозитория.
// Локально база остаётся корнем.
const base = process.env.GITHUB_PAGES ? '/3umph-site/' : '/'

export default defineConfig({
  base,
  plugins: [react()],
})
