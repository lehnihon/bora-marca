/** Preset mínimo de Vitest: ambiente Node, sem globals implícitos. */
export const nodeTestConfig = {
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts'],
    passWithNoTests: false,
  },
};

export default nodeTestConfig;
