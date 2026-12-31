import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { edition,templateHash,uses,setups } from './waiver.mjs';
import { when } from './booking-preview.mjs';

// Generate a review copy locally, on demand. Never send appointment data to a PDF service.
export async function samplePDF(bytes,record) {
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==templateHash || record.edition!==edition || record.simulation!==true || record.mark!=='SAMPLE')
    throw Error('The original waiver version is unavailable.');
  const pdf=await PDFDocument.load(bytes,{updateMetadata:false});
  const [first,terms,last]=pdf.getPages();
  const body=await pdf.embedFont(StandardFonts.HelveticaBold);
  const mark=await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  const blue=rgb(.05,.23,.38), red=rgb(.68,.19,.02);
  function put(page,x,y,width,value,size=11,color=blue,font=body) {
    const text=String(value).replace(/[\r\n\t]/g,' ').trim();
    const scale=Math.min(size,width*size/Math.max(1,font.widthOfTextAtSize(text,size)));
    if(scale<6)throw Error('A field is too long for this template.');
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
  put(last,44,618,290,'Sample only',25,red,mark);
  const date=new Date(record.at),timeZone='America/New_York';
  put(last,358,620,108,date.toLocaleDateString('en-US',{timeZone}));
  put(last,488,620,80,date.toLocaleTimeString('en-US',{timeZone,hour:'numeric',minute:'2-digit',timeZoneName:'short'}),9);
  for(const page of [first,terms,last]){
    put(page,42,737,255,'SIMULATION ONLY  /  NO LEGAL SIGNATURE',9,red);
    put(page,308,737,260,edition+'  /  '+record.id,8);
  }
  put(terms,42,711,512,'Sample review and e-sign consent recorded   /   '+new Date(record.at).toISOString(),9);
  pdf.setTitle('EFItrix | Simulated dyno waiver • '+edition);
  return pdf.save();
}
