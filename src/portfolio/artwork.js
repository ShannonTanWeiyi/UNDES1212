// Empty slots are navigation scaffolding, never substitute portfolio work.
const palette=['#d8d3c7','#bcc9c0','#d5c0ad','#b7c3ca','#d4ccbc','#bcb8b0','#c7c7ba','#d4c7c1'];
export function placeholder(index,label='作品待上传',color){
 const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');
 x.fillStyle=color||palette[index%palette.length];x.fillRect(0,0,600,800);
 x.strokeStyle='#18181835';x.lineWidth=1;x.strokeRect(32,32,536,736);
 x.fillStyle='#181818';x.font='16px Arial';x.fillText('UNDES / ARCHIVE',58,81);
 x.font='150px Georgia';x.fillText(String(index+1).padStart(2,'0'),52,398);
 x.fillRect(58,580,36,2);x.font='22px Arial';x.fillText(label,58,635);
 x.font='15px Arial';x.fillText('内容待补充 · 非真实作品',58,679);
 return c.toDataURL('image/png');
}
export function recordCover(record,index){
 const c=document.createElement('canvas');c.width=600;c.height=600;const x=c.getContext('2d');
 x.fillStyle=record.color;x.fillRect(0,0,600,600);x.fillStyle='#181818';x.font='16px Arial';x.fillText('UNDES / RECORD COLLECTION',34,42);
 x.beginPath();x.arc(300,265,177,0,Math.PI*2);x.fill();
 x.strokeStyle='#ffffff20';for(let r=66;r<171;r+=8){x.beginPath();x.arc(300,265,r,0,Math.PI*2);x.stroke();}
 x.fillStyle=record.color;x.beginPath();x.arc(300,265,55,0,Math.PI*2);x.fill();x.fillStyle='#181818';x.font='32px Georgia';x.textAlign='center';x.fillText(String(index+1).padStart(2,'0'),300,277);x.textAlign='left';
 x.font='27px Arial';x.fillText(record.title,34,495,532);x.font='19px Arial';x.fillText(record.artist,34,531,532);x.font='13px Arial';x.fillText('导航封套 · 非原版专辑封面',34,577);return c.toDataURL('image/png');
}
export function collectionItems(id,collection){
 if(id==='records')return window.UNDES_RECORDS.map((r,i)=>({...r,src:r.cover||recordCover(r,i),alt:r.cover?r.album+' 封面':r.title+'的导航封套',description:r.note,record:true}));
 const actual=(collection.photos||[]).map((p,i)=>({...p,id:p.id||id+'-'+i,description:p.description||collection.description||'',alt:p.alt||p.title}));
 const sections=(collection.sections||[]).map((s,i)=>({...s,id:id+'-section-'+i,title:s.title,description:s.body,textOnly:true,src:placeholder(i,s.title)}));
 if(actual.length||sections.length)return [...actual,...sections];
 return Array.from({length:collection.mode==='cards'?4:8},(_,i)=>({id:id+'-pending-'+i,title:'待上传 '+String(i+1).padStart(2,'0'),src:placeholder(i,collection.slotLabel||'作品待上传'),alt:'待上传作品占位卡',pending:true,description:collection.empty||'真实作品尚未添加。'}));
}
