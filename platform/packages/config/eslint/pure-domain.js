module.exports = {
  extends: ['./index.js'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          'firebase*',
          'react',
          'react-dom',
          '@firebase/*',
          'next',
          'next/*',
        ],
        message: 'Domain layer must be PURE. No Firebase, no React.',
      },
    ],
  },
};
