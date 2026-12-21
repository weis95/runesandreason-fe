import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Representative private material from each game, including the final boss scene.
const privateText = [
  'Old flood charter',
  'Nineteen dry trials already covered this case.',
  'He plants a forged writ.',
  'The stranger in the glass',
  'You let the children speak into the glass',
  'A night of swings',
  'Build a listening circuit',
  'A loop of rope catches the skiff',
  'A bolt splits the relay tower',
];
for (const folder of ['.next/static', '.next/server/app', 'public']) {
  const files = await readdir(folder, { recursive: true, withFileTypes: true });
  for (const entry of files) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    if (entry.name === 'hollow-prior.jpg') throw new Error('Public boss artwork: ' + file);
    if (
      folder === '.next/server/app'
        ? !/\.(html|rsc|txt)$/.test(file)
        : !/\.(js|json|map|html|txt)$/.test(file)
    )
      continue;
    const text = await readFile(file, 'utf8');
    if (privateText.some((marker) => text.includes(marker)))
      throw new Error('Private guild content in ' + file);
  }
}
