import { cp, mkdir, readFile, rm, writeFile, realpath } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { resolveConfig, interpolate } from '../src/js/content.js';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const configPath = path.join(projectRoot, 'src/wedding.config.js');
export const serializeConfig = settings => '// Invitation settings — edit here or open /edit on the local server.\n// Local media paths are relative to this project; HTTPS media URLs also work.\nexport default ' + JSON.stringify(settings, null, 2) + ';\n';
export async function loadSettings() {
  return (await import(pathToFileURL(configPath).href + '?v=' + Date.now() + Math.random())).default;
}
export async function localMediaPath(relative) {
  if (path.isAbsolute(relative)) throw new Error('Media paths must be relative to the project.');
  const source = await realpath(path.resolve(projectRoot, relative));
  const roots = [path.join(projectRoot, 'reference/images') + path.sep, path.join(projectRoot, 'assets') + path.sep];
  if (source !== path.join(projectRoot, 'reference/music.mp3') && !roots.some(root => source.startsWith(root))) {
    throw new Error('Local media must be in assets/ or reference/images/ (or reference/music.mp3).');
  }
  return source;
}
export async function prepareSettings(settings) {
  const config = resolveConfig(settings);
  const assets = [];
  for (const media of Object.values(config.media)) {
    if (media.url.startsWith('https://')) continue;
    const source = await localMediaPath(media.path);
    await readFile(source);
    assets.push({source, url:media.url});
  }
  const template = await readFile(path.join(projectRoot, 'src/index.html'), 'utf8');
  const html = interpolate(template, config, true);
  // Validate copy that only appears after an interaction as well.
  for (const value of Object.values(config.interaction)) interpolate(value, config);
  interpolate(config.share.message, config);
  return {config, assets, template, html};
}
export async function buildSite(settings, output = path.join(projectRoot, 'dist')) {
  const {assets, html} = await prepareSettings(settings);
  await rm(output, {recursive:true, force:true});
  await mkdir(output, {recursive:true});
  await writeFile(path.join(output, 'index.html'), html);
  await writeFile(path.join(output, 'wedding.config.js'), serializeConfig(settings));
  await cp(path.join(projectRoot, 'src/js'), path.join(output, 'js'), {recursive:true});
  await cp(path.join(projectRoot, 'src/edit'), path.join(output, 'edit'), {recursive:true});
  const layers = ['base.css', 'invitation.css', 'photos-petals.css'];
  const css = await Promise.all(layers.map(name => readFile(path.join(projectRoot, 'src/styles', name), 'utf8')));
  await writeFile(path.join(output, 'style.css'), css.join(''));
  for (const {source, url} of assets) {
    const target = path.join(output, url);
    await mkdir(path.dirname(target), {recursive:true});
    await cp(source, target);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildSite(await loadSettings());
  console.log('Built dist/ — invitation, editor, configuration, and media.');
}
