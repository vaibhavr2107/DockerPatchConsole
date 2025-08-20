import path from "path";

// Environment configuration
export const config = {
  // Server configuration
  port: parseInt(process.env.PORT || '5000', 10),
  host: "0.0.0.0",
  nodeEnv: process.env.NODE_ENV || "development",
  
  // TLS/HTTPS configuration
  tls: {
    certPath: process.env.TLS_CRT_PATH,
    keyPath: process.env.TLS_KEY_PATH,
    httpsPort: parseInt(process.env.HTTPS_PORT || "8443", 10),
  },
  
  // GitLab configuration
  gitlab: {
    url: process.env.GITLAB_URL || "https://gitlab.com",
    token: process.env.GITLAB_TOKEN || "glpat-YQqq1InjkqWW2XCH61WM1m86MQp1OmhxaHhqCw.01.120ji42l3",
    projectId: process.env.GITLAB_PROJECT_ID || "73472795",
  },
  
  // Storage configuration
  storage: {
    dataFile: path.join(process.cwd(), "patch-requests.json"),
    artifactsFile: path.join(process.cwd(), "pipeline-artifacts.json"),
    artifactsDownloadDir: path.join(process.cwd(), "data", "artifacts"),
  },
  
  // Database configuration (for future PostgreSQL migration)
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.PGHOST,
    port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : undefined,
    database: process.env.PGDATABASE,
    username: process.env.PGUSER,
    password: process.env.PGPASSWORD,
  },
  
  // Application configuration
  app: {
    name: "Base Image Patching Automation",
    version: "1.0.0",
    description: "GitLab CI/CD pipeline automation for base image patching",
  },
  
  // Artifact processing configuration
  artifacts: {
    variablesFileName: "variables_output.json",
    baseImageVersionField: "base_image_version",
    maxDownloadSize: 100 * 1024 * 1024, // 100MB limit
    supportedFormats: ["zip", "tar.gz", "tar"],
  },
} as const;

export default config;