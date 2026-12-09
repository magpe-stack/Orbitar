/* PDF offline: imagem JPEG de alta resolução, sem dependências. */
(function(root){
'use strict';
function layout(bounds, paper='A4', orientation='auto', header=0){
 if(!bounds||![bounds.w,bounds.h].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(header)||header<0||header>100)throw new RangeError('Dimensões inválidas');
 const sizes={A4:[595.28,841.89],A3:[841.89,1190.55],A5:[419.53,595.28],Carta:[612,792]};
 let [w,h]=sizes[paper]||sizes.A4; const margin=24;
 if(paper==='mapa'){w=Math.max(144,Math.min(14400,bounds.w*.75+48));h=Math.max(144,Math.min(14400,bounds.h*.75+48+header));}
 else if(orientation==='landscape'||(orientation==='auto'&&bounds.w>bounds.h)) [w,h]=[h,w];
 const scale=Math.min((w-2*margin)/bounds.w,(h-2*margin-header)/bounds.h);
 return {w,h,margin,scale,x:(w-bounds.w*scale)/2,y:margin+header+(h-2*margin-header-bounds.h*scale)/2};
}
function encode(jpeg,pw,ph,iw,ih){
 const enc=new TextEncoder(), chunks=[], offsets=[0];let length=0;
 function add(s){const b=typeof s==='string'?enc.encode(s):s;chunks.push(b);length+=b.length;}
 function obj(n,s){offsets[n]=length;add(n+' 0 obj\n');add(s);add('\nendobj\n');}
 add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
 offsets[4]=length;add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);add(jpeg);add('\nendstream\nendobj\n');
 const stream=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q\n`;obj(5,`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);const xref=length;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});
}
root.MapearPDF={layout,encode};if(typeof module!=='undefined')module.exports=root.MapearPDF;
})(globalThis);
