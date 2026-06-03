declare module "pacote" {
  export interface ManifestResult {
    name: string;
    version: string;
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    repository?: unknown;
    maintainers?: unknown[];
    time?: Record<string, string>;
    dist?: {
      tarball?: string;
    };
  }

  export interface PackumentResult {
    time?: Record<string, string>;
    versions?: Record<string, ManifestResult>;
    "dist-tags"?: Record<string, string>;
  }

  const pacote: {
    manifest(spec: string, options?: Record<string, unknown>): Promise<ManifestResult>;
    extract(spec: string, destination: string, options?: Record<string, unknown>): Promise<void>;
    packument(spec: string, options?: Record<string, unknown>): Promise<PackumentResult>;
  };

  export default pacote;
}
