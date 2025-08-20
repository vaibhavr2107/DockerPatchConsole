import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import yauzl from 'yauzl';
import { promisify } from 'util';
import config from '../config';

export async function ensureDirectoryExists(dirPath: string): Promise<void> {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

export async function saveArtifactFile(pipelineId: string, data: ArrayBuffer): Promise<string> {
  const artifactDir = path.join(config.storage.artifactsDownloadDir, pipelineId);
  await ensureDirectoryExists(artifactDir);
  
  const filePath = path.join(artifactDir, 'artifacts.zip');
  await fs.writeFile(filePath, Buffer.from(data));
  
  return filePath;
}

export async function extractZipFile(zipPath: string, extractDir: string): Promise<void> {
  await ensureDirectoryExists(extractDir);

  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        reject(err);
        return;
      }

      if (!zipfile) {
        reject(new Error('Failed to open zip file'));
        return;
      }

      zipfile.readEntry();

      zipfile.on('entry', async (entry) => {
        if (/\/$/.test(entry.fileName)) {
          // Directory entry
          const dirPath = path.join(extractDir, entry.fileName);
          try {
            await ensureDirectoryExists(dirPath);
          } catch (error) {
            reject(error);
            return;
          }
          zipfile.readEntry();
        } else {
          // File entry
          zipfile.openReadStream(entry, async (err, readStream) => {
            if (err) {
              reject(err);
              return;
            }

            if (!readStream) {
              reject(new Error('Failed to open read stream'));
              return;
            }

            const filePath = path.join(extractDir, entry.fileName);
            const fileDir = path.dirname(filePath);
            
            try {
              await ensureDirectoryExists(fileDir);
              const writeStream = fsSync.createWriteStream(filePath);
              
              readStream.pipe(writeStream);
              
              writeStream.on('close', () => {
                zipfile.readEntry();
              });
              
              writeStream.on('error', (error: Error) => {
                reject(error);
              });
            } catch (error) {
              reject(error);
            }
          });
        }
      });

      zipfile.on('end', () => {
        resolve();
      });

      zipfile.on('error', (error) => {
        reject(error);
      });
    });
  });
}

export async function findVariablesFile(extractDir: string): Promise<string | null> {
  try {
    const files = await fs.readdir(extractDir, { recursive: true });
    
    for (const file of files) {
      if (typeof file === 'string' && file.includes(config.artifacts.variablesFileName)) {
        return path.join(extractDir, file);
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error searching for variables file:', error);
    return null;
  }
}

export async function extractBaseImageVersion(variablesFilePath: string): Promise<string | null> {
  try {
    const content = await fs.readFile(variablesFilePath, 'utf-8');
    const variables = JSON.parse(content);
    
    return variables[config.artifacts.baseImageVersionField] || null;
  } catch (error) {
    console.error('Error extracting base image version:', error);
    return null;
  }
}

export async function checkIfArtifactExists(pipelineId: string): Promise<boolean> {
  const artifactPath = path.join(config.storage.artifactsDownloadDir, pipelineId, 'artifacts.zip');
  try {
    await fs.access(artifactPath);
    return true;
  } catch {
    return false;
  }
}

export async function deleteZipFile(zipPath: string): Promise<void> {
  try {
    await fs.unlink(zipPath);
    console.log(`🗑️  Deleted zip file: ${zipPath}`);
  } catch (error) {
    console.warn(`⚠️  Failed to delete zip file ${zipPath}:`, error);
  }
}