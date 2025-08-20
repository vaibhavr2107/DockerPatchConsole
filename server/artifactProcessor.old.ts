import fs from "fs/promises";
import path from "path";
import { createWriteStream } from "fs";
import yauzl from "yauzl";
import { promisify } from "util";
import config from "./config";
import { mkdirp } from "mkdirp";

const openZip = promisify(yauzl.open);

export interface ProcessedArtifact {
  pipelineId: string;
  downloadPath: string;
  extractedPath: string;
  baseImageVersion: string;
  variablesFound: boolean;
  variablesPath?: string;
}

export async function downloadAndProcessArtifact(
  pipelineId: string,
  downloadUrl: string,
  authToken: string
): Promise<ProcessedArtifact> {
  const artifactDir = path.join(config.storage.artifactsDownloadDir, pipelineId);
  const zipPath = path.join(artifactDir, "artifacts.zip");
  const extractPath = path.join(artifactDir, "extracted");

  // Create directories
  await mkdirp(artifactDir);
  await mkdirp(extractPath);

  // Download the artifact zip
  console.log(`🔄 Downloading artifact for pipeline ${pipelineId}...`);
  const response = await fetch(downloadUrl, {
    headers: {
      'Authorization': `Bearer ${authToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download artifact: ${response.status} ${response.statusText}`);
  }

  // Check file size
  const contentLength = response.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > config.artifacts.maxDownloadSize) {
    throw new Error(`Artifact too large: ${contentLength} bytes (max: ${config.artifacts.maxDownloadSize})`);
  }

  // Save to file
  const fileStream = createWriteStream(zipPath);
  if (!response.body) {
    throw new Error("No response body");
  }

  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fileStream.write(value);
    }
  } finally {
    fileStream.end();
    reader.releaseLock();
  }

  console.log(`✅ Downloaded artifact to ${zipPath}`);

  // Extract the zip file
  console.log(`🔄 Extracting artifact...`);
  await extractZipFile(zipPath, extractPath);
  console.log(`✅ Extracted artifact to ${extractPath}`);

  // Search for variables_output.json and extract base image version
  const baseImageVersion = await findBaseImageVersion(extractPath);
  const variablesPath = await findVariablesFile(extractPath);

  return {
    pipelineId,
    downloadPath: zipPath,
    extractedPath: extractPath,
    baseImageVersion,
    variablesFound: !!variablesPath,
    variablesPath,
  };
}

async function extractZipFile(zipPath: string, extractPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        reject(err);
        return;
      }

      if (!zipfile) {
        reject(new Error("Failed to open zip file"));
        return;
      }

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        const fullPath = path.join(extractPath, entry.fileName);

        if (/\/$/.test(entry.fileName)) {
          // Directory entry
          mkdirp(fullPath).then(() => {
            zipfile.readEntry();
          }).catch(reject);
        } else {
          // File entry
          mkdirp(path.dirname(fullPath)).then(() => {
            zipfile.openReadStream(entry, (err, readStream) => {
              if (err) {
                reject(err);
                return;
              }

              if (!readStream) {
                reject(new Error("Failed to open read stream"));
                return;
              }

              const writeStream = createWriteStream(fullPath);
              readStream.pipe(writeStream);

              writeStream.on("close", () => {
                zipfile.readEntry();
              });

              writeStream.on("error", reject);
              readStream.on("error", reject);
            });
          }).catch(reject);
        }
      });

      zipfile.on("end", () => {
        resolve();
      });

      zipfile.on("error", reject);
    });
  });
}

async function findVariablesFile(extractPath: string): Promise<string | undefined> {
  try {
    const files = await findFileRecursively(extractPath, config.artifacts.variablesFileName);
    return files.length > 0 ? files[0] : undefined;
  } catch (error) {
    console.error("Error searching for variables file:", error);
    return undefined;
  }
}

async function findBaseImageVersion(extractPath: string): Promise<string> {
  try {
    const variablesFile = await findVariablesFile(extractPath);
    
    if (!variablesFile) {
      console.log(`⚠️  ${config.artifacts.variablesFileName} not found in extracted files`);
      return "NA";
    }

    console.log(`📄 Found variables file: ${variablesFile}`);
    const content = await fs.readFile(variablesFile, 'utf-8');
    const variables = JSON.parse(content);

    const baseImageVersion = variables[config.artifacts.baseImageVersionField];
    
    if (baseImageVersion) {
      console.log(`✅ Found base image version: ${baseImageVersion}`);
      return baseImageVersion;
    } else {
      console.log(`⚠️  Field '${config.artifacts.baseImageVersionField}' not found in variables file`);
      return "NA";
    }
  } catch (error) {
    console.error("Error extracting base image version:", error);
    return "NA";
  }
}

async function findFileRecursively(dir: string, filename: string): Promise<string[]> {
  const results: string[] = [];
  
  async function search(currentDir: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        
        if (entry.isDirectory()) {
          await search(fullPath);
        } else if (entry.name === filename) {
          results.push(fullPath);
        }
      }
    } catch (error) {
      // Directory might not be accessible, skip it
      console.warn(`Cannot access directory ${currentDir}:`, error);
    }
  }
  
  await search(dir);
  return results;
}

export async function checkIfArtifactExists(pipelineId: string): Promise<boolean> {
  try {
    const artifactDir = path.join(config.storage.artifactsDownloadDir, pipelineId);
    const extractPath = path.join(artifactDir, "extracted");
    await fs.access(extractPath);
    return true;
  } catch {
    return false;
  }
}