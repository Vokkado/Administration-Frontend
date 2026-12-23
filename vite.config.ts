import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Al publicar, el panel solo puede hablar con nuestro servidor, Cognito y Google. En desarrollo queda la lista amplia de
 * index.html. Si falta una variable no toca nada: mejor la lista amplia que un panel que no entra.
 */
function strictConnections(env: Record<string, string>): Plugin {
  const WIDE = 'http://localhost:3000 https://*.amazonaws.com https://*.amazoncognito.com'
  return {
    name: 'strict-connections',
    apply: 'build',
    transformIndexHtml(html) {
      const api = env.VITE_API_BASE_URL
      const region = env.VITE_COGNITO_USER_POOL_ID?.split('_')[0]
      if (!api || !region) return html
      if (!html.includes(WIDE)) throw new Error('index.html: cambió connect-src, revisar vite.config.ts')
      return html.replace(WIDE, `${new URL(api).origin} https://cognito-idp.${region}.amazonaws.com`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), strictConnections(loadEnv(mode, process.cwd(), 'VITE_'))],
}))
