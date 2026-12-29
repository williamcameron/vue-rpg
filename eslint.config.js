import vue from 'eslint-plugin-vue'
import globals from 'globals'

export default [
  ...vue.configs['flat/base'],
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: { globals: globals.browser },
    rules: {
      'no-undef': 'error',
      'vue/no-parsing-error': 'error'
    }
  }
]
