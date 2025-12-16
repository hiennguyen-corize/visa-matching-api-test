import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

import { mockupFile } from '../mockups/file/mockupFile.helper';

export function createFile(count: number): string[] {
  const fileUris = mockupFile(count);

  const tempFilePaths = [];

  for (let i = 0; i < fileUris.length; i++) {
    const base64Data = fileUris[i].fileUri.replace(
      /^data:image\/png;base64,/,
      '',
    );

    const tempDir = os.tmpdir();

    const tempFilePath = path.join(tempDir, `temp-image${i}.png`);

    fs.writeFileSync(tempFilePath, base64Data, 'base64');

    tempFilePaths.push(tempFilePath);
  }

  return tempFilePaths;
}
