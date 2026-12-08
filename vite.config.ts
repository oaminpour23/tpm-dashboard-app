import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// In `npm run dev`, serve GET /api/sheets with the same handler Vercel runs,
// reading the Google settings from the git-ignored .env.local.
// `SAMPLE_DATA=1 npm run dev` serves sample/data.json instead, to preview a program's layout with no key.
function devApi(): Plugin {
  return {
    name: 'dev-api-sheets',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), 'GOOGLE_'))
      server.middlewares.use('/api/sheets', async (req, res) => {
        try {
          if (process.env.SAMPLE_DATA === '1') {
            const { samplePayload } = await server.ssrLoadModule('/src/data/sample.ts')
            res.setHeader('Cache-Control', 'no-store')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(samplePayload()))
            return
          }
          const { GET } = await server.ssrLoadModule('/api/sheets.ts')
          const response: Response = await GET(new Request(`http://localhost${req.originalUrl ?? '/api/sheets'}`))
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(await response.text())
        } catch (e) {
          server.config.logger.error(`dev /api/sheets failed: ${(e as Error).message}`)
          res.statusCode = 500
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Dev server could not run /api/sheets', sheet: '' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devApi()],
  // node_modules is a symlink to node_modules.nosync (iCloud); keep the symlinked path so
  // Vite still recognizes packages as dependencies instead of inlining them.
  resolve: { preserveSymlinks: true },
})
