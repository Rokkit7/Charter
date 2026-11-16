// https://docs.expo.dev/guides/using-eslint/
const {defineConfig} = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
    expoConfig,
    {
        ignores: ['dist/*'],
    },
    {
        files: ['src/domain/**/*.ts'],
        rules: {
            'no-restricted-imports': ['error', {patterns: [{
                group: ['react', 'react-native', 'expo-*', '@/providers/*', '@/features/*', '@/infrastructure/*'],
                message: 'Domain rules must remain independent of UI, framework, and persistence adapters.',
            }]}],
        },
    },
]);
