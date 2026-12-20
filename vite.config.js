import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  // 프로덕션 빌드(GitHub Pages)에서는 저장소 하위 경로를 사용하고, 로컬 개발 서버에서는 루트 경로를 유지한다.
  base: command === 'build' ? '/01_Management-sheet_1219/' : '/',
  plugins: [react(), tailwindcss()],
}))
