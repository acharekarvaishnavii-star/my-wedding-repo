import settings from '../wedding.config.js';
import { resolveConfig, interpolate } from './content.js';
const preview = typeof document !== "undefined" ? document.getElementById("preview-settings") : null;
export const config = resolveConfig(preview ? JSON.parse(preview.textContent) : settings);
export const weddingDate = new Date(config.wedding.dateTime);
export const text = key => interpolate(`{{${key}}}`, config);
