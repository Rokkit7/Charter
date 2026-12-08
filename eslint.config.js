// https://docs.expo.dev/guides/using-eslint/
const {defineConfig} = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
    expoConfig,
    {
        files: ['src/**/*.tsx'],
        rules: {
            complexity: ['error', 12],
            'max-lines-per-function': ['error', {max: 100, skipBlankLines: true, skipComments: true}],
        },
    },
    {
        files: ['server/src/**/*.ts'],
        rules: {
            'no-restricted-syntax': ['error',
                {selector: "CallExpression[callee.property.name='prepare'] > :matches(Literal, TemplateLiteral)", message: 'Put SQL in server/sql/queries.sql and use a named statement.'},
                {selector: "CallExpression[callee.property.name='exec'] > :matches(Literal, TemplateLiteral)", message: 'Put SQL in server/sql/queries.sql and use a named statement.'},
            ],
        },
    },
    {
        files: ['src/features/accounts/**/*.tsx', 'src/features/auth/**/*.tsx'],
        rules: {'no-restricted-syntax': ['error', {selector: 'JSXText[value=/[A-Za-z]/]', message: 'Use a localized content resource for user-facing text.'}]},
    },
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
