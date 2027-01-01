// 3 MiB becomes 4,194,304 base64 characters. Leave space for the JSON envelope.
export const maxBytes=3*1024*1024;
export const perSide=10;
const calibrations=['hpt','bin','cal','m1pkg','m1arch','hcf','esp','map','ftm','ftm2','hefi','gcf','terx','mot','hex'];
const supported=[...calibrations,'hpl','m1log','csv','log','txt'];
const calibrationKind=kind=>['shop','source','shop-source'].includes(kind);
const typesFor=kind=>calibrationKind(kind)?calibrations:supported;
export const acceptFiles=kind=>typesFor(kind).map(ext=>'.'+ext).join(',');

// Saved visits once supported simulated receipt and delivery. Only count
// calibration attachments. Legacy files predate roles and are newest first.
export function normalizeSavedFiles(r){
  if(!r?.baseFile)return r;
  const files=(r.files||[]).filter(f=>f.id&&!fileIssue(f,'source'));
  const source=files.findLast(f=>f.shop?f.kind==='shop-source':
    f.kind==='source'||(!f.kind&&r.received&&f.name===r.source));
  const delivered=!!source&&files.some(f=>f.shop&&(f.kind==='shop'||(!f.kind&&r.delivered)));
  return {...r,source:source?.name||'',received:!!source,delivered,ready:delivered&&!!r.ready};
}

export function reserveIssue(r,kind,used){
  if(!r.baseFile)return '';
  if(kind==='log'&&!r.received&&used>=perSide-1)return 'The last upload is reserved for the base or OE calibration.';
  if(kind.startsWith('shop')&&kind!=='shop'&&!r.delivered){
    if(used>=perSide-1)return 'The last upload is reserved for the EFItrix startup calibration.';
    if(!r.received&&kind!=='shop-source'&&used>=perSide-2)return 'Save the last two uploads for the original and startup calibrations.';
  }
  return '';
}

const reserved=/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])\s*\./i;
const disguised=/\.(?:exe|dll|com|msi|msp|scr|hta|html?|svg|bat|cmd|ps1|vbs|vbe|js|jse|wsf|lnk|url|cpl|reg|jar|app|sh)\s*\./i;
export function fileIssue(file,kind){
  const name=file?.name;
  if(typeof name!=='string'||!/^[a-z0-9][a-z0-9 _().+-]{0,90}\.[a-z0-9]{2,6}$/i.test(name)||
     name.includes('..')||reserved.test(name)||disguised.test(name))
    return 'Use a short filename with a single file type, such as Viper-01.hpt.';
  const ext=name.split('.').pop().toLowerCase();
  if(!supported.includes(ext))return 'Choose a supported calibration, log or text file.';
  if(!typesFor(kind).includes(ext))return 'Choose a calibration file or switch to Log or supporting file.';
  if(!Number.isInteger(file.size)||file.size<=0)return 'This file is empty. Choose a saved sample file.';
  if(file.size>maxBytes)return 'This file exceeds 3 MB. Export a smaller sample or a shorter log.';
  return '';
}

// Reject recognizable executable and active document signatures. Native
// tuning packages can be binary, XML or ZIP, so do not require a text MIME.
export function contentIssue(bytes,name){
  const bad='This file looks like a program, script or document. Choose a calibration or log.';
  const id=bytes.byteLength>=4?new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0):0;
  if((bytes[0]===77&&bytes[1]===90)||[0x7f454c46,0xfeedface,0xfeedfacf,0xcefaedfe,0xcffaedfe].includes(id))return bad;
  const text=/\.(txt|csv)$/i.test(name);
  const utf16=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'';
  const body=new TextDecoder(utf16||'utf-8').decode(text?bytes:bytes.subarray(0,2048));
  if(/^\s*(?:#!\s*\/|<!doctype\s+html\b|<(?:html|script|svg|iframe|hta:application)\b|\[InternetShortcut\]|@echo\s+off\b|%PDF-)/i.test(body))return bad;
  if(text){
    if(!body.trim()||body.includes('\0'))return 'Choose a nonempty text export or upload the original calibration format.';
    // Keep signed numeric readings. Never rewrite data to neutralize formulas.
    if(/\.csv$/i.test(name)&&/(?:^|[,;\t\r\n]) *(?:" *)?(?:=|[+\-@][A-Za-z_][A-Za-z_0-9.]* *\()/m.test(body))
      return 'Export a CSV with values only. This one appears to contain formulas.';
  }
  return '';
}

export async function checksum(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function verifiedBytes(file,response){
  const fail='File verification failed. Refresh the appointment and try again.';
  if(!response||response.name!==file.name||response.id!==file.id||fileIssue(file,file.kind)||
     typeof response.data!=='string'||response.data.length!==Math.ceil(file.size/3)*4)throw Error(fail);
  const raw=atob(response.data);
  if(raw.length!==file.size)throw Error(fail);
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  if(contentIssue(bytes,file.name)||await checksum(bytes)!==response.sha256||
     (file.sha256 && file.sha256!==response.sha256))throw Error(fail);
  return bytes;
}
