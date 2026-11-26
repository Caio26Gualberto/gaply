import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  if (!env.VITE_API_BASE_URL) {
    throw new Error(
      'VITE_API_BASE_URL não definida. Configure a variável no .env local ou nas variáveis de ambiente do deploy.',
    )
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
