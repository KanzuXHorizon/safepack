export interface SandboxResult {
  supported: boolean;
  executed: boolean;
  exitCode?: number;
  stdout?: string;
  stderr?: string;
  warning?: string;
  command?: string[];
  packageRoot?: string;
}
