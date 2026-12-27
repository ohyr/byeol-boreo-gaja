import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'public', 'node_modules', '.wrangler'] },
  {
    files: ['src/**/*.{ts,tsx}', 'server/**/*.ts', 'vite.config.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/scenes/shared/painted-texture.ts', 'src/scenes/shared/useModel.ts'],
    rules: {
      // Both go black when the browser's graphics process dies and comes back.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'three', importNames: ['CanvasTexture'], message: 'Use paintedTexture (src/scenes/shared/painted-texture.ts).' },
            { name: '@react-three/drei', importNames: ['useGLTF', 'Gltf'], message: 'Use useModel or preloadModel (src/scenes/shared/useModel.ts).' },
          ],
        },
      ],
    },
  },
  {
    // shadcn/ui files are kept as generated; they export variant helpers next to the component.
    files: ['src/components/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['scripts/**/*.mjs', 'eslint.config.js'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.node },
  },
)
