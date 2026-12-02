import { cp, mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destination = path.join(root, 'outputs', 'mcp');

if (process.platform !== 'win32') {
  throw new Error('The bundled standalone MCP runtime is prepared when building on Windows.');
}

await mkdir(destination, { recursive: true });
await Promise.all([
  copyFile(process.execPath, path.join(destination, 'node.exe')),
  copyFile(path.join(root, 'mcp', 'server.cjs'), path.join(destination, 'server.cjs')),
  copyFile(path.join(root, 'assets', 'icons.json'), path.join(destination, 'icons.json')),
  copyFile(path.join(root, 'assets', 'ru-aliases.json'), path.join(destination, 'ru-aliases.json')),
  cp(path.join(root, 'assets', 'uicons-regular-rounded', 'svg'), path.join(destination, 'svg'), { recursive: true })
]);

await writeFile(path.join(destination, 'README.txt'), [
  'Bundled MCP runtime for Uicons Studio.',
  'It is installed together with the app under resources/mcp.',
  'Configure your MCP client with the JSON shown in the app MCP panel.',
  'The icon pack is Uicons Regular Rounded by Flaticon.'
].join('\r\n'), 'utf8');

const metadata = JSON.parse(await readFile(path.join(destination, 'icons.json'), 'utf8'));
console.log(`Prepared MCP runtime with ${metadata.info.count} icons.`);
