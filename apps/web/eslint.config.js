import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const TEXT = '/^(?!Calendia$)(?=.*[A-Za-zÀ-ÿ]{2})/'
const TEXT_ATTRIBUTES = '/^(alt|aria-label|buttonLabel|description|label|placeholder|title|tooltip)$/'
const message = 'Texto visível vem do catálogo em src/i18n/locales (ver ai/context/i18n.md).'

const TRANSLATED_FILES = [
  'src/components/*.tsx',
  'src/components/{brand,csv-import,ui}/**/*.{ts,tsx}',
  'src/components/{billing,layout}/**/*.{ts,tsx}',
  'src/features/**/*.{ts,tsx}',
  'src/pages/{landing,legal}/**/*.{ts,tsx}',
  'src/pages/*.tsx',
  'src/{app,main,router}.tsx',
]

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: TRANSLATED_FILES,
    ignores: [
      'src/features/consulta/join-page.tsx',
      'src/features/formularios/public-page.tsx',
      'src/features/formularios/components/public-question.tsx',
      'src/pages/legal/{privacy-policy,terms-of-use}.*.tsx',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `JSXText[value=${TEXT}]`, message },
        { selector: `JSXAttribute[name.name=${TEXT_ATTRIBUTES}] > Literal[value=${TEXT}]`, message },
        {
          selector: `:matches(JSXElement, JSXFragment) > JSXExpressionContainer > :matches(ConditionalExpression, LogicalExpression) > Literal[value=${TEXT}]`,
          message,
        },
        { selector: "CallExpression[callee.object.name='toast'] > :matches(Literal, TemplateLiteral).arguments", message },
      ],
    },
  },
])
