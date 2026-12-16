// Builds both apps in demo mode into ./pages: the patient site at /, staff at /admin/.
import { execSync } from 'node:child_process'
import { cpSync, rmSync, writeFileSync } from 'node:fs'

rmSync('pages', { recursive: true, force: true })
execSync('npm run build', { stdio: 'inherit', env: { ...process.env, VITE_DEMO: 'true' } })
cpSync('frontend/dist', 'pages', { recursive: true })
cpSync('admin/dist', 'pages/admin', { recursive: true })
writeFileSync('pages/.nojekyll', '')
