import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  {
    rules: {
      // Plain <img> on purpose: Cloudinary does the resizing (see src/lib/image.ts).
      '@next/next/no-img-element': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },
  { ignores: ['.next/**', '.open-next/**', '.wrangler/**', 'drizzle/**', 'next-env.d.ts'] },
];

export default config;
