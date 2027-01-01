import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { edition,templateHash,uses,setups,validInk } from './waiver.mjs';
import { when } from './booking-preview.mjs';

// Generate a review copy locally, on demand. Never send appointment data to a PDF service.
export async function waiverPDF(bytes,record) {
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  const signed=record.previewOnly===true && record.templateHash===hash && record.reviewed && record.consent &&
    (record.method==='type'||(record.method==='draw'&&validInk(record.ink)));
  if(hash!==templateHash || record.edition!==edition || (!signed && !(record.simulation===true && record.mark==='SAMPLE')))
    throw Error('The original waiver version is unavailable.');
  const pdf=await PDFDocument.load(bytes,{updateMetadata:false});
  const [first,terms,last]=pdf.getPages();
  const body=await pdf.embedFont(StandardFonts.HelveticaBold);
  const mark=await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  const blue=rgb(.05,.23,.38), red=rgb(.68,.19,.02);
  const overflow=[];
  const chars=new Set(body.getCharacterSet());
  // Built-in PDF fonts are WinAnsi. Preserve unsupported code points as readable
  // Unicode references in the export. The stored copy always has the original text.
  const printable=value=>Array.from(String(value).replace(/\s+/g,' ').trim(),
    c=>chars.has(c.codePointAt(0))?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
  function wrap(value){
    const lines=[];
    let current='',width=0;
    for(const c of printable(value)){
      const advance=body.widthOfTextAtSize(c,10);
      if(width+advance>508){lines.push(current);current='';width=0}
      current+=c;width+=advance;
    }
    if(current)lines.push(current);
    return lines;
  }
  function put(page,x,y,width,value,size=11,color=blue,font=body) {
    const text=printable(value);
    const scale=Math.min(size,width*size/Math.max(1,font.widthOfTextAtSize(text,size)));
    if(scale<6){
      const ref='Field '+(overflow.length+1);
      overflow.push(ref,...wrap(text));
      return put(page,x,y,width,ref+' (see notes)',9);
    }
    page.drawText(text,{x,y:792-y,font,size:scale,color});
  }
  const tick=(page,x,y)=>put(page,x+2,y,10,'X',12);
  put(first,44,196,330,record.name);
  put(first,398,196,170,when(record.start),10);
  put(first,44,250,63,record.year);
  put(first,128,250,151,record.make);
  put(first,302,250,262,record.model);
  tick(first,record.setup===setups[0]?53:261,349);
  tick(last,record.use===uses[0]?53:321,188);
  put(last,44,560,288,record.name);
  put(last,358,560,207,[record.year,record.make,record.model].join(' '));
  if(signed){
    const notes=wrap(record.concerns);
    if(notes.length>4){
      put(first,44,656,515,'See attached operator notes.');
      overflow.push('Operator notes',...notes);
    }else notes.forEach((line,i)=>put(first,44,632+i*24,520,line,10));
    put(last,44,684,288,record.county);
    put(last,358,684,207,record.region);
    if(record.method==='type')put(last,44,616,288,record.signer,24,blue,mark);
    else {
      const xy=([x,y])=>({x:45+x*.34,y:792-587-y*.18});
      for(const stroke of record.ink)for(let i=1;i<stroke.length;i++)
        last.drawLine({start:xy(stroke[i-1]),end:xy(stroke[i]),thickness:1.2,color:blue});
    }
  }else put(last,44,618,290,'Sample only',25,red,mark);
  const date=new Date(record.at),timeZone='America/New_York';
  put(last,358,620,108,date.toLocaleDateString('en-US',{timeZone}));
  put(last,488,620,80,date.toLocaleTimeString('en-US',{timeZone,hour:'numeric',minute:'2-digit',timeZoneName:'short'}),9);
  for(let i=0;i<overflow.length;i+=41){
    const extra=pdf.addPage([612,792]);
    put(extra,42,60,520,'EFItrix  /  Additional notes  /  '+(i/41+1),16);
    overflow.slice(i,i+41).forEach((line,j)=>put(extra,42,90+j*15,520,line,10));
  }
  for(const page of pdf.getPages()){
    put(page,42,737,255,signed?'SIGNED TEST COPY  /  NO LEGAL EFFECT':'SIMULATION ONLY  /  NO LEGAL SIGNATURE',9,red);
    put(page,308,737,260,edition+'  /  '+record.id,8);
  }
  if(signed){
    put(terms,42,698,524,record.reviewText,9);
    put(terms,42,710,524,record.consentText,9);
    put(terms,42,722,524,(record.method==='draw'?'Drawn':'Typed')+' electronic signature  /  '+date.toISOString(),9);
  }else put(terms,42,711,512,'Sample review and e-sign consent recorded   /   '+date.toISOString(),9);
  pdf.setTitle('EFItrix | '+(signed?'Signed test':'Simulated')+' dyno waiver • '+edition);
  return pdf.save();
}
