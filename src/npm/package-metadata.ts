export interface PackageMetadata {
  name: string;
  version?: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  publishTime?: string;
  repository?: unknown;
  maintainers?: unknown[];
  tarballUrl?: string;
  source: "local" | "registry";
  rootPath: string;
}
