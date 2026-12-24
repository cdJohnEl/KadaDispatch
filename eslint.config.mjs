import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  // Copied from shadcn/ui as is.
  { files: ['components/ui/**'], rules: { 'react-hooks/set-state-in-effect': 'off' } },
  { ignores: ['.next/**', 'next-env.d.ts'] },
];

export default config;
