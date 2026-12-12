// Shared by the build and browser: no DOM dependency.
export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function getValue(data, key) {
  const value = key.split('.').reduce((obj, part) => obj?.[part], data);
  if (value === undefined || value === null || typeof value === 'object') throw new Error(`Unknown configuration value: ${key}`);
  return String(value);
}
export function interpolate(text, data, escape = false, stack = []) {
  return text.replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
    if (stack.includes(key)) throw new Error(`Circular configuration reference: ${key}`);
    const value = interpolate(getValue(data, key), data, false, [...stack, key]);
    return escape ? escapeHtml(value) : value;
  });
}
export function resolveConfig(input) {
  const config = structuredClone(input);
  if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(config.wedding.dateTime)) throw new Error('wedding.dateTime must contain an explicit timezone offset.');
  const date = new Date(config.wedding.dateTime);
  if (!Number.isFinite(date.getTime())) throw new Error('Invalid wedding.dateTime');
  const format = (locale, options) => new Intl.DateTimeFormat(locale, {timeZone:config.wedding.timeZone,...options}).format(date);
  const mr = n => String(n).replace(/\d/g, d => '०१२३४५६७८९'[d]);
  const english = format('en-GB', {day:'numeric',month:'long',year:'numeric'});
  const marathi = format('mr-IN', {day:'numeric',month:'long',year:'numeric'}).replaceAll(',', '');
  const weekdayMr = format('mr-IN', {weekday:'long'});
  const weekdayEn = format('en-GB', {weekday:'long'});
  const hour = Number(format('en-GB', {hour:'numeric',hourCycle:'h23'}));
  const minutes = format('en-GB', {minute:'2-digit'}).padStart(2,'0');
  const clock = `${hour % 12 || 12}:${minutes}`;
  const period = hour < 12 ? 'AM' : 'PM';
  config.date = {
    english, marathi, englishLong:`${weekdayEn}, ${english}`,
    cover:`${weekdayMr}, दि. ${marathi}`, event:`${weekdayMr}, ${marathi}`,
    day:format('mr-IN', {day:'numeric'}), monthYear:format('en-GB', {month:'long',year:'numeric'}).toUpperCase(),
    weekdays:`${weekdayMr} · ${weekdayEn}`, timeEnglish:`${clock} ${period}`, timeMixed:`${mr(clock)} ${period}`,
    timeMarathi:`${hour < 12 ? 'सकाळी' : hour < 16 ? 'दुपारी' : hour < 20 ? 'सायंकाळी' : 'रात्री'} ${mr(clock)} वा.`
  };
  for (const [key, media] of Object.entries(config.media)) {
    if (/^https:\/\//.test(media.path)) media.url = media.path;
    else {
      if (/^[a-z]+:/i.test(media.path)) throw new Error(`Use a project-relative path or HTTPS URL for media.${key}.path`);
      const ext = media.path.match(/\.[a-z0-9]+$/i)?.[0];
      if (!ext) throw new Error(`Missing media extension: ${media.path}`);
      media.url = `media/${key}${ext}`;
    }
  }
  for (const url of [config.venue.mapsUrl,config.site.fontStylesheet,config.links.whatsApp]) {
    if (!/^https:\/\//.test(url)) throw new Error('External links must use HTTPS');
  }
  if (config.links.publicInvitation && !/^https?:\/\//.test(config.links.publicInvitation)) throw new Error('publicInvitation must be an HTTP(S) URL or empty');
  for (const name of ['home','couple','date','events','photos','venue']) {
    if (!/^(#|https:\/\/)/.test(config.links[name])) throw new Error(`Invalid navigation URL: ${name}`);
  }
  return config;
}
