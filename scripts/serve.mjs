import http from 'node:http';
import { receiveImage } from './uploads.mjs';
import { readFile, stat, writeFile, rename, rm, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildSite, loadSettings, prepareSettings, localMediaPath, projectRoot, configPath, serializeConfig } from './build.mjs';
import { interpolate } from '../src/js/content.js';

const root = path.join(projectRoot, 'dist');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.gif':'image/gif', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.wav':'audio/wav', '.m4a':'audio/mp4' };
const revision = buffer => createHash('sha256').update(buffer).digest('hex');
const json = (res, status, data) => { res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'}); res.end(JSON.stringify(data)); };
function checkShape(value, expected, key = 'settings') {
  if (typeof expected === 'string') {
    if (typeof value !== 'string' || value.length > 12000) throw new Error(`${key} must be text (up to 12,000 characters).`);
    return;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${key} must be an object.`);
  if (Object.keys(value).sort().join('|') !== Object.keys(expected).sort().join('|')) throw new Error(`Unexpected or missing fields in ${key}. Reload the editor.`);
  for (const child of Object.keys(expected)) checkShape(value[child], expected[child], `${key}.${child}`);
}
async function body(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new Error('Expected application/json.');
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size > 1024 * 1024) throw new Error('Settings exceed 1 MB.'); chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString());
}
export function createServer() {
  let saving = false;
  return http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '';
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) return json(res, 403, {error:'Local access only.'});
      if (req.headers.origin && req.headers.origin !== `http://${host}`) return json(res, 403, {error:'Cross-origin editor access is not allowed.'});
      if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, {error:'Cross-site access is not allowed.'});
      const url = new URL(req.url, `http://${host}`);
      if (url.pathname === '/api/upload-image' && req.method === 'POST') {
        return json(res, 201, await receiveImage(req, projectRoot));
      }
      if (url.pathname === '/api/config' && req.method === 'GET') {
        const source = await readFile(configPath);
        return json(res, 200, {settings:await loadSettings(), revision:revision(source)});
      }
      if (['/api/preview','/api/config'].includes(url.pathname) && req.method === 'POST') {
        const payload = await body(req);
        const current = await loadSettings();
        checkShape(payload.settings, current);
        if (url.pathname === '/api/preview') {
          const {config, template} = await prepareSettings(payload.settings);
          for (const media of Object.values(config.media)) if (!media.url.startsWith('https://')) media.url = `/api/media?path=${encodeURIComponent(media.path)}`;
          let html = interpolate(template, config, true);
          const embedded = JSON.stringify(payload.settings).replaceAll('<','\\u003c');
          html = html.replace('<head>', '<head><base href="/">').replace('<script type="module"', `<script type="application/json" id="preview-settings">${embedded}</script><script type="module"`);
          return json(res, 200, {html});
        }
        if (saving) return json(res, 409, {error:'Another save is in progress. Try again shortly.'});
        saving = true;
        let stage, previous, moved = false;
        const tempConfig = configPath + '.pending';
        try {
          const original = await readFile(configPath);
          if (payload.revision !== revision(original)) return json(res, 409, {error:'Settings changed outside this editor. Reload to load the latest version before saving.'});
          stage = await mkdtemp(path.join(projectRoot, '.editor-build-'));
          await buildSite(payload.settings, stage);
          if (revision(await readFile(configPath)) !== payload.revision) return json(res, 409, {error:'Settings changed during this save. Reload before saving again.'});
          await writeFile(tempConfig, serializeConfig(payload.settings));
          previous = stage + '-previous';
          await rename(root, previous); moved = true;
          try {
            await rename(stage, root);
            await rename(tempConfig, configPath);
          } catch (error) {
            await rm(root, {recursive:true, force:true});
            await rename(previous, root); moved = false;
            throw error;
          }
          moved = false;
          await rm(previous, {recursive:true, force:true});
          return json(res, 200, {settings:payload.settings, revision:revision(await readFile(configPath))});
        } finally {
          saving = false;
          if (stage) await rm(stage, {recursive:true, force:true});
          if (moved && previous) await rename(previous, root).catch(() => {});
          await rm(tempConfig, {force:true});
        }
      }
      if (!['GET','HEAD'].includes(req.method)) return json(res, 405, {error:'Method not allowed.'});
      let file;
      if (url.pathname === '/api/media') {
        file = await localMediaPath(url.searchParams.get('path') || '');
        if (!types[path.extname(file).toLowerCase()]?.match(/^(image|audio)\//)) throw new Error('Unsupported media format.');
      } else {
        const pathname = decodeURIComponent(url.pathname);
        file = path.resolve(root, '.' + pathname);
        if (file !== root && !file.startsWith(root + path.sep)) return json(res, 403, {error:'Forbidden.'});
        if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
      }
      const content = await readFile(file);
      res.writeHead(200, {'Content-Type':types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length':content.length, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      json(res, error.status || (error.code === 'ENOENT' ? 404 : 400), {error:error.code === 'ENOENT' ? 'A configured file was not found. Check its path.' : error.message});
    }
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  createServer().listen(port, '127.0.0.1', () => console.log(`Invitation: http://127.0.0.1:${port}\nEditor: http://127.0.0.1:${port}/edit`));
}
