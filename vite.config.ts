import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vercels förhandsversioner visar appen med testdata och når aldrig databasen.
// Produktion och lokala byggen styrs av miljövariablerna i .env.example.
const isPreview = process.env.VERCEL_ENV === 'preview'

export default defineConfig({
  plugins: [react()],
  define: isPreview
    ? { 'import.meta.env.VITE_MAINTENANCE_MODE': '"false"', 'import.meta.env.VITE_DEMO_MODE': '"true"' }
    : {},
})
