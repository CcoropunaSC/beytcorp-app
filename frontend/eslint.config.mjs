import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/** Restricciones comunes a todo `src/` (sección 10 y 13.2 del contrato). */
const baseRestrictedPaths = [
  {
    name: '@heroicons/react/24/outline',
    message: 'Importa cada icono por su ruta: @heroicons/react/24/outline/NombreIcon.',
  },
  {
    name: '@heroicons/react/24/solid',
    message: 'Importa cada icono por su ruta: @heroicons/react/24/solid/NombreIcon.',
  },
  {
    name: 'motion/react',
    importNames: ['motion'],
    message: 'Usa `m` con LazyMotion para reducir el bundle.',
  },
];

const noBarrelPattern = {
  group: ['**/index', '**/index.ts'],
  message: 'Sin barrel files: importa directamente desde el archivo.',
};

/** Construye la regla `no-restricted-imports` sumando patrones por capa. */
function restrictImports(extraPatterns = []) {
  return ['error', { paths: baseRestrictedPaths, patterns: [noBarrelPattern, ...extraPatterns] }];
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { ignoreRestSiblings: true, argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-depth': ['error', 3],
      'no-restricted-imports': restrictImports(),
    },
  },
  {
    // `ui/` no conoce el negocio (criterio 15).
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictImports([
        {
          group: [
            '@/components/sections/*',
            '@/components/layout/*',
            '@/content/*',
            '@/features/*',
          ],
          message: 'Los componentes de ui/ no importan secciones, layout, contenido ni features.',
        },
      ]),
    },
  },
  {
    // Las secciones y el layout reciben sus datos por props (criterio 14).
    files: ['src/components/sections/**/*.{ts,tsx}', 'src/components/layout/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictImports([
        { group: ['@/content/*'], message: 'Recibe el contenido por props desde app/.' },
      ]),
    },
  },
  // `schema.d.ts` se genera desde el OpenAPI de la central (`npm run api:types`).
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts', 'src/lib/central/schema.d.ts']),
]);

export default eslintConfig;
