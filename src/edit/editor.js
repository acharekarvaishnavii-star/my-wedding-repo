import { resolveConfig, interpolate } from '/js/content.js';
const $ = id => document.getElementById(id);
const groups = [
  ['couple','♡','Couple','The happy couple','The names at the heart of your invitation.'],
  ['events','◷','Date & events','A day to remember','Set the date, the time, and every little celebration.'],
  ['venue','⌖','Venue','A place to celebrate','Help your guests find their way to your special day.'],
  ['media','▧','Photos & music','Your story, in pictures','Bring your invitation to life with the moments you love.'],
  ['wording','✎','Wording','In your own words','Make every welcome, blessing, and little detail yours.'],
  ['settings','⚙','Links & settings','The finishing touches','Your links, sharing message, and invitation settings.']
];
let settings, saved, revision, active = 'couple', previewTimer, controller, generation = 0, valid = false, busy = false, uploading = false, draftAvailable;
const storageKey = 'wedding-invitation-editor-draft-v1';
const frame = $('preview');
const get = key => key.split('.').reduce((obj, part) => obj?.[part], settings);
function set(key, value) { const parts = key.split('.'); const last = parts.pop(); parts.reduce((obj, part) => obj[part], settings)[last] = value; }
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
function dirty() { return saved && !equal(settings,saved); }
function el(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
function notice(message = '') { $('notice').textContent = message; $('notice').hidden = !message; }
function persistDraft() { try { if (dirty()) localStorage.setItem(storageKey, JSON.stringify({settings,revision})); else localStorage.removeItem(storageKey); } catch {} }
function state(label) {
  $('save').disabled = !dirty() || !valid || busy || uploading;
  $('discard').disabled = !dirty() || busy || uploading;
  document.querySelectorAll('.image-upload-button, .nav-item').forEach(button => button.disabled = uploading);
  $('save').textContent = busy ? 'Saving…' : 'Save changes';
  $('save-state').textContent = label || (dirty() ? 'Unsaved changes' : 'All changes saved');
  $('change-count').textContent = dirty() ? 'Your draft is not saved to the invitation yet.' : 'Your changes appear in the preview.';
  $('project-name').textContent = `${settings?.couple.groom.name || ''} & ${settings?.couple.bride.name || ''}`;
}
async function request(url, body, signal) {
  const response = await fetch(url, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal} : {signal});
  let data;
  try { data = await response.json(); } catch { throw new Error('The editor needs the local server. Start it with npm run dev.'); }
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
  return data;
}
function field(key, label, {hint='', multiline=false, type='text'} = {}) {
  const wrap = el('label','field');
  wrap.append(el('span','field-label',label));
  const input = el(multiline ? 'textarea' : 'input');
  if (!multiline) input.type = type;
  input.value = get(key); input.dataset.path = key; input.name = key;
  input.addEventListener('input', () => { set(key,input.value); changed(); });
  wrap.append(input);
  if (hint) wrap.append(el('small','field-hint',hint));
  return wrap;
}
function card(title, icon, fields) {
  const box = el('section','card'), heading = el('div','card-heading');
  heading.append(el('span','card-icon',icon),el('h3','',title)); box.append(heading,...fields); return box;
}
function imageUploader(key, title, previewImage, pathField) {
  const box=el('div','image-upload');
  const picker=el('input');picker.type='file';picker.accept='image/jpeg,image/png,image/webp,image/gif';picker.hidden=true;picker.dataset.uploadFor=key;picker.setAttribute('aria-label',`Choose image for ${title}`);
  const button=el('button','image-upload-button', '＋ Upload image');button.type='button';button.setAttribute('aria-label',`Upload image for ${title}`);
  const status=el('p','upload-status','JPG, PNG, WebP or GIF · up to 12 MB');status.setAttribute('role','status');
  button.addEventListener('click',()=>picker.click());
  picker.addEventListener('change',async()=>{
    const file=picker.files?.[0];if(!file)return;
    if(uploading){picker.value='';return;}
    const type=file.type || ({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif'}[file.name.split('.').pop().toLowerCase()]);
    let objectUrl;
    uploading=true;state();pathField.querySelector('input').disabled=true;
    button.textContent='Uploading…';status.textContent='Checking your image…';status.classList.remove('upload-error');
    try {
      if(!['image/jpeg','image/png','image/webp','image/gif'].includes(type))throw new Error('Choose a JPG, PNG, WebP, or GIF image.');
      if(file.size>12*1024*1024)throw new Error('Image must be 12 MB or smaller.');
      if(!file.size)throw new Error('This image is empty. Choose another file.');
      objectUrl=URL.createObjectURL(file);
      await new Promise((resolve,reject)=>{const image=new Image();image.onload=resolve;image.onerror=()=>reject(new Error('This file could not be opened as an image.'));image.src=objectUrl;});
      status.textContent='Uploading '+file.name+'…';
      const response=await fetch('/api/upload-image',{method:'POST',headers:{'Content-Type':type},body:file});
      const result=await response.json();if(!response.ok)throw new Error(result.error || 'Upload failed. Please try again.');
      set(`media.${key}.path`,result.path);pathField.querySelector('input').value=result.path;
      previewImage.src='/api/media?path='+encodeURIComponent(result.path);
      status.textContent=file.name+' uploaded. Save changes to apply.';
      changed();
    }catch(error){status.textContent=error.message;status.classList.add('upload-error');}
    finally{if(objectUrl)URL.revokeObjectURL(objectUrl);uploading=false;pathField.querySelector('input').disabled=false;button.textContent='＋ Upload image';picker.value='';state();}
  });
  box.append(button,picker,status);return box;
}
function dateFields() {
  const wrap=el('div','field-grid'); wrap.style.gridTemplateColumns='1fr 1fr';
  const match = settings.wedding.dateTime.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})$/);
  let day = match?.[1] || '', time = match?.[2] || '', offset = match?.[3] || '+05:30';
  for (const [type,label,value] of [['date','Wedding date',day],['time','Ceremony time',time]]) {
    const labelEl=el('label','field'), input=el('input'); labelEl.append(el('span','field-label',label)); input.type=type; input.value=value; input.required=true;
    input.addEventListener('input',()=>{ if(type==='date') day=input.value; else time=input.value; settings.wedding.dateTime=`${day}T${time}:00${offset}`; changed(); }); labelEl.append(input); wrap.append(labelEl);
  }
  const offsetWrap=el('label','field'); offsetWrap.append(el('span','field-label','UTC offset'));
  const input=el('input'); input.value=offset; input.placeholder='+05:30'; input.addEventListener('input',()=>{offset=input.value; settings.wedding.dateTime=`${day}T${time}:00${offset}`; changed();}); offsetWrap.append(input,el('small','field-hint','India is +05:30. Use the offset for your ceremony location.'));
  return [wrap,offsetWrap,field('wedding.timeZone','Display timezone',{hint:'For example, Asia/Kolkata. Keep it consistent with the UTC offset.'})];
}
function render() {
  const group=groups.find(g=>g[0]===active);
  $('section-title').textContent=group[3]; $('section-description').textContent=group[4];
  document.querySelectorAll('.nav-item').forEach(button=>{const chosen=button.dataset.section===active; button.classList.toggle('active',chosen); if(chosen)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  const area=$('fields'); area.replaceChildren();
  if(active==='couple') {
    for(const [person,title,icon] of [['groom','The groom','♧'],['bride','The bride','❀']]) {
      const row=el('div','field-grid'); row.append(field(`couple.${person}.name`,'First name'),field(`couple.${person}.initial`,'Initial'));
      area.append(card(title,icon,[row,field(`couple.${person}.fullName`,'Full name',{hint:'You can keep the name reference and change the surname.'}),field(`couple.${person}.marathiName`,'Name in Marathi'),field(`copy.${person}Family`,'Family details',{multiline:true}),field(`copy.${person}Address`,'Hometown / address')]));
    }
    area.append(el('div','section-tip','✧  Names update across the invitation and sharing message. Marathi names and initials are yours to write.'));
  } else if(active==='events') {
    area.append(card('Wedding day','◷',dateFields()));
    for(const [title,keys] of [['Haldi',[['haldiTitle','Title'],['events_section_event_date','Date'],['haldiTime','Time'],['haldiVenue','Venue']]],['Wedding ceremony',[['ceremonyTitle','Title'],['events_section_event_date_2','Date'],['ceremonyTime','Time'],['ceremonyVenue','Venue']]],['Lunch',[['lunchTitle','Title'],['events_section_event_date_3','Date'],['lunchTimeMarathi','Time in Marathi'],['lunchTimeEnglish','Time in English']]]]) area.append(card(title,'✧',keys.map(([key,label])=>field('copy.'+key,label))));
    area.append(el('div','section-tip','Date references follow the wedding day automatically. Haldi and lunch times are separate; update their wording in the share message too.'));
  } else if(active==='venue') {
    area.append(card('The celebration venue','⌖',[
      field('venue.name','Venue name'),field('venue.marathiName','Venue name in Marathi'),field('site.city','City'),field('venue.shortAddress','Short address'),
      field('copy.venueAddressEnglishLine1','English address · line 1'),field('copy.venueAddressEnglishLine2','English address · line 2'),field('copy.venueAddressMarathiLine1','Marathi address · line 1'),field('copy.venueAddressMarathiLine2','Marathi address · line 2'),field('venue.mapsUrl','Google Maps link',{type:'url'}),field('venue.shareAddress','Address for sharing')
    ]));
  } else if(active==='media') {
    const names={ganapati:'Opening artwork',opening:'Welcome photograph',groom:'Groom portrait',bride:'Bride portrait',celebration:'Celebration photograph',blessings:'Closing photograph',music:'Background music'};
    for(const [key,item] of Object.entries(settings.media)) {
      const media=el(key==='music'?'audio':'img',key==='music'?'media-audio':'media-image');
      media.src = item.path.startsWith('https://')?item.path:'/api/media?path='+encodeURIComponent(item.path);
      if(key==='music'){media.controls=true;media.preload='none';}else{media.alt=names[key];media.loading='lazy';}
      media.addEventListener('error',()=>{media.title='Preview unavailable. Check the path or URL.';});
      const pathField=field(`media.${key}.path`,key==='music'?'Music path or URL':'Image path or URL',{hint:'Use a project path such as assets/photo.jpg, or an HTTPS URL.'});
      pathField.querySelector('input').addEventListener('change',()=>{media.src=item.path.startsWith('https://')?item.path:'/api/media?path='+encodeURIComponent(item.path);});
      const items=[media];
      if(key!=='music') items.push(imageUploader(key, names[key], media, pathField));
      items.push(pathField); if(item.alt!==undefined)items.push(field(`media.${key}.alt`,'Image description'));
      area.append(card(names[key],key==='music'?'♫':'▧',items));
    }
    area.append(el('div','section-tip','Upload a photo to replace any image, then Save changes to apply it to your invitation. You can also enter an existing local path or HTTPS URL. Music still uses a path or URL.'));
  } else if(active==='wording') {
    const searchWrap=el('div','filter'), search=el('input'); search.type='search';search.placeholder='Find a heading, caption, or phrase…'; search.setAttribute('aria-label','Search invitation wording');searchWrap.append(search);area.append(searchWrap);
    const list=el('div');area.append(list);
    const friendly={pageTitle:'Browser title',welcomeHeading:'Welcome heading',welcomeMessage:'Welcome message',invitationHeading:'Invitation heading',closingBlessing:'Closing blessing',openingPrayerLine1:'Opening prayer · line 1',openingPrayerLine2:'Opening prayer · line 2'};
    const rows=[];
    for(const [key,value] of Object.entries(settings.copy)) {
      const label=friendly[key]||key.replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase());
      const row=card(label,'✎',[field('copy.'+key,'Text',{multiline:value.length>80,hint:'References such as {{couple.groom.name}} keep repeated details in sync.'})]);
      row.append(el('small','copy-key',key)); list.append(row);rows.push({row,key});
    }
    search.addEventListener('input',()=>{for(const {row,key} of rows)row.hidden=!(key+' '+get('copy.'+key)).toLowerCase().includes(search.value.toLowerCase());});
  } else {
    area.append(card('General','⚙',[field('site.language','Page language',{hint:'en for English, mr for Marathi.'}),field('site.themeColor','Browser theme color',{type:'color'}),field('site.fontStylesheet','Font stylesheet URL',{type:'url'}),field('links.publicInvitation','Published invitation URL',{hint:'Leave empty to share the current page URL. Set this before sharing with guests.'})]));
    area.append(card('Navigation & links','↗',Object.keys(settings.links).filter(k=>k!=='publicInvitation').map(key=>field('links.'+key,key.replace(/^./,s=>s.toUpperCase()),{hint:key==='photos'?'The original gallery is absent. Use #events to link to celebration photos.':''}))));
    area.append(card('Share your invitation','♡',[field('share.message','WhatsApp message',{multiline:true,hint:'Names, wedding date, and venue references resolve automatically.'})]));
    area.append(card('Buttons & interaction labels','✧',Object.keys(settings.interaction).map(key=>field('interaction.'+key,key.replace(/([a-z])([A-Z])/g,'$1 $2')))));
  }
}
function changed() {
  generation++;controller?.abort();valid=false;persistDraft();state();clearTimeout(previewTimer);
  $('preview-status').textContent='Updating preview…';
  previewTimer=setTimeout(updatePreview,450);
}
async function updatePreview(jump=false) {
  const id=++generation; controller?.abort();controller=new AbortController();
  try {
    // Fast validation before a server roundtrip.
    resolveConfig(settings);
    const {html}=await request('/api/preview',{settings},controller.signal);
    if(id!==generation)return;
    let y=0; try {y=frame.contentWindow.scrollY;}catch{}
    frame.onload=()=>{
      try {
        frame.contentDocument.addEventListener('click', event => {
          const anchor = event.target.closest?.('a');
          const href = anchor?.getAttribute('href');
          if (href?.startsWith('#')) {
            event.preventDefault();
            frame.contentDocument.getElementById(href.slice(1))?.scrollIntoView({behavior:'smooth'});
          }
        });
        const targets={couple:'.cover',events:'#date',venue:'#venue',media:'.story-photo-opening',wording:'.welcome',settings:'.cover'};
        if(jump) frame.contentDocument.querySelector(targets[active])?.scrollIntoView();
        else frame.contentWindow.scrollTo(0,y);
      }catch{}
    };
    frame.srcdoc=html;valid=true;notice();state();$('preview-status').textContent='Up to date · draft preview';
  } catch(error) {
    if(error.name==='AbortError'||id!==generation)return;
    valid=false;notice(error.message);state();$('preview-status').textContent='Showing the last valid preview';
  }
}
for(const [id,icon,label] of groups){const button=el('button','nav-item');button.dataset.section=id;button.append(el('span','nav-icon',icon),el('span','',label));button.addEventListener('click',()=>{if(!settings)return;active=id;render();updatePreview(true);});$('sections').append(button);}
$('save').addEventListener('click',async()=>{
  if(busy||uploading||!valid)return;
  busy=true;state();const snapshot=structuredClone(settings);
  try {
    const result=await request('/api/config',{settings:snapshot,revision});
    saved=structuredClone(result.settings);revision=result.revision;persistDraft();notice();
    $('preview-status').textContent='Saved to your invitation';
  }catch(error){notice(error.message);}finally{busy=false;state();}
});
$('discard').addEventListener('click',()=>$('discard-dialog').showModal());
$('discard-dialog').addEventListener('close',()=>{if($('discard-dialog').returnValue==='discard'){settings=structuredClone(saved);persistDraft();render();valid=false;state();updatePreview(true);}});
$('restore-draft').addEventListener('click',()=>{settings=draftAvailable.settings;$('recovery').hidden=true;render();changed();});
$('dismiss-draft').addEventListener('click',()=>{$('recovery').hidden=true;try{localStorage.removeItem(storageKey);}catch{}});
for(const [id,wide] of [['phone-view',false],['wide-view',true]])$(id).addEventListener('click',()=>{$('device').classList.toggle('wide',wide);$('phone-view').setAttribute('aria-pressed',String(!wide));$('wide-view').setAttribute('aria-pressed',String(wide));});
for(const [id,preview] of [['show-fields',false],['show-preview',true]])$(id).addEventListener('click',()=>{document.querySelector('.workspace').classList.toggle('preview-only',preview);$('show-fields').setAttribute('aria-pressed',String(!preview));$('show-preview').setAttribute('aria-pressed',String(preview));});
window.addEventListener('beforeunload',event=>{if(dirty()){event.preventDefault();event.returnValue='';}});
try {
  const result=await request('/api/config');settings=result.settings;saved=structuredClone(settings);revision=result.revision;
  try {draftAvailable=JSON.parse(localStorage.getItem(storageKey));}catch{}
  if(draftAvailable&&draftAvailable.revision===revision&&!equal(draftAvailable.settings,saved))$('recovery').hidden=false;
  render();state();await updatePreview();
} catch(error){notice(error.message);$('fields').replaceChildren(el('p','section-tip','Run npm run dev from your project, then open http://127.0.0.1:4173/edit. Editing and saving require the local server.'));$('save-state').textContent='Server unavailable';}
