// The mailer verifies the saved visit destination. The dashboard and review
// copies use the same layout with an inert button and no appointment URL.
export function renderCustomerMail(message,link=''){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const heading=escape(message.subject.replace(/^\[EFItrix test\] /,''));
  const cta=heading.startsWith('Time approved')?'Review appointment &amp; deposit':
    heading.includes('sheet needed')?'Complete build sheet':heading.includes('startup file')?'View files &amp; checks':'View appointment';
  const [intro,tail]=message.body.split('\n\nView appointment\n');
  if(link&&!tail?.startsWith(link+'\n'))throw Error('Missing appointment link');
  const parts=intro.split('\n\n').map(s=>escape(s).replaceAll('\n','<br>'));
  const slot=parts.pop();
  const buttonStyle='background:#ff812f;color:#10161b;display:inline-block;text-decoration:none;border-radius:5px;padding:14px 20px;font:bold 16px Arial;max-width:100%;box-sizing:border-box';
  const greeting=parts.shift();
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#edf0f2;font:16px Arial,sans-serif;color:#20262b">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 10px">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:570px;background:#fff;text-align:left;border-radius:10px">',
    '<tr><td style="background:#141a1f;border-top:4px solid #ff772c;padding:20px 24px;font:bold italic 25px Arial;color:white">EFI<span style="color:#ff883e">trix</span></td></tr>',
    '<tr><td style="padding:22px 24px;color:#20262b;font:16px/1.55 Arial,sans-serif;overflow-wrap:anywhere">',
    '<h1 style="font:bold 25px/1.2 Arial;margin:0 0 18px">'+heading+'</h1>',
    greeting+'<p>'+parts.shift()+'</p>',
    '<div style="background:#eef3f6;border-left:4px solid #f67529;padding:14px 16px;font-weight:bold">'+slot+'</div>',
    parts.map(p=>'<p>'+p+'</p>').join(''),
    link?'<a style="'+buttonStyle+'" href="'+escape(link)+'">'+cta+'</a>':
      '<span style="'+buttonStyle+'">'+cta+'</span><p style="font-size:14px;color:#506070">Example only · Appointment button disabled</p>',
    link&&message.privateUrl?'<p style="font-size:13px;color:#52606a">This link is private and expires in seven days. Please don’t forward it.</p>':'',
    '<p style="margin:22px 0 0">EFItrix<br><span style="font-size:13px;color:#52606a">Professional Tuning &amp; Airflow Research</span></p>',
    '</td></tr></table><p style="font:12px Arial;color:#596671">Preview #1 · Owner test only · No payment will be taken</p>',
    '</td></tr></table></body></html>'
  ].join('');
}
