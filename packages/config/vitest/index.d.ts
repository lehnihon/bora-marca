export interface NodeTestConfig {
  test: {
    environment: 'node';
    globals: false;
    include: string[];
    passWithNoTests: boolean;
  };
}
export const nodeTestConfig: NodeTestConfig;
export default nodeTestConfig;
