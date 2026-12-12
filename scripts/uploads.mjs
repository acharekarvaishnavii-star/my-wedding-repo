import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }
export function imageExtension(bytes, type) {
  if (type === 'image/jpeg' && bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return '.jpg';
  if (type === 'image/png' && bytes.length >= 24 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.toString('ascii',12,16) === 'IHDR') return '.png';
  if (type === 'image/gif' && bytes.length >= 13 && ['GIF87a','GIF89a'].includes(bytes.toString('ascii',0,6))) return '.gif';
  if (type === 'image/webp' && bytes.length >= 20 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') return '.webp';
  fail('Choose a valid JPG, PNG, WebP, or GIF image.');
}
export async function receiveImage(req, projectRoot) {
  const type = req.headers['content-type']?.split(';')[0];
  if (!['image/jpeg','image/png','image/webp','image/gif'].includes(type)) fail('Supported formats: JPG, PNG, WebP, GIF.',415);
  if (Number(req.headers['content-length']) > MAX_IMAGE_BYTES) fail('Image must be 12 MB or smaller.',413);
  let size=0;const chunks=[];
  for await(const chunk of req) { size+=chunk.length;if(size>MAX_IMAGE_BYTES)fail('Image must be 12 MB or smaller.',413);chunks.push(chunk); }
  const bytes=Buffer.concat(chunks);
  const extension=imageExtension(bytes,type);
  const root=await realpath(projectRoot),assets=path.join(root,'assets'),uploads=path.join(assets,'uploads');
  await mkdir(assets,{recursive:true});
  if(await realpath(assets)!==assets)fail('The assets directory must not be a symbolic link.');
  await mkdir(uploads,{recursive:true});
  if(await realpath(uploads)!==uploads)fail('The upload directory must not be a symbolic link.');
  const name=randomUUID()+extension;
  await writeFile(path.join(uploads,name),bytes,{flag:'wx'});
  return {path:`assets/uploads/${name}`,size,type};
}
