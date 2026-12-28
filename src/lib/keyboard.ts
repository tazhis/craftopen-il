import { zipSync, strToU8 } from 'fflate';
import { buildKeycap, initialCap, type Cap } from './keycaps.ts';
import { exportBinaryStl, exportMultiColor3mf, type MeshPart3D } from './export3d.ts';

export type Model='MX'|'K270';
export type Board=Record<string,Cap>;
type Key={id:string;x:number;y:number;w:number;h:number;media:boolean};
export function keyboard(model:Model) {
  const keys:Key[]=[];
  function row(x:number,y:number,...items:(string|[string,number,number?])[]) {
    for(const item of items) {
      const [id,w=1,h=1]=typeof item==='string'?[item]:item;
      if(id) keys.push({x,y,w,h,id,media:y===0});
      x+=w;
    }
  }
  const k=model==='K270';
  if(k) row(0,0,'Play','Mute','Vol −','Vol +',['',7],'Web','Mail','Power','Calc');
  row(0,1,'Esc','', 'F1','F2','F3','F4',['',.5],'F5','F6','F7','F8',['',.5],'F9','F10','F11','F12');
  row(0,2,...'`1234567890-=', ['Backspace',2]);
  row(0,3,['Tab',1.5],...'QWERTYUIOP[]',k?['',.25]:['\\',1.5]);
  if(k) row(13.75,3,['Enter',1.25,2]);
  row(0,4,['Caps',1.75],..."ASDFGHJKL;'",k?'#':['Enter',2.25]);
  if(k) row(0,5,['Shift L',1.25],'\\');
  else row(0,5,['Shift L',2.25]);
  row(2.25,5,...'ZXCVBNM,./',['Shift R',2.75]);
  if(k) row(0,6,['Ctrl L',1.5],['Win',1.25],['Alt',1.25],['Space',6],['AltGr',1.25],['Win R',1.25],'Menu',['Ctrl R',1.5]);
  else row(0,6,['Ctrl L',1.25],['Win',1.25],['Alt',1.25],['Space',6.25],['AltGr',1.25],['Win R',1.25],['Menu',1.25],['Ctrl R',1.25]);
  row(15.25,1,'PrtSc','ScrLk','Pause');
  row(15.25,2,'Ins','Home','PgUp');
  row(15.25,3,'Del','End','PgDn');
  row(16.25,5,'↑');
  row(15.25,6,'←','↓','→');
  row(18.5,2,'Num Lock','Num /','Num *','Num -');
  row(18.5,3,'Num 7','Num 8','Num 9',['Num +',1,2]);
  row(18.5,4,'Num 4','Num 5','Num 6');
  row(18.5,5,'Num 1','Num 2','Num 3',['Num Enter',1,2]);
  row(18.5,6,['Num 0',2],'Num .');
  return keys;
}
export function fitKey(model:Model,key:Key,source:Cap=initialCap):Cap {
  const mount=key.media||key.h>1||key.w>(model==='MX'?1.75:1)?'tile':model==='MX'?'MX':key.y===1?'F':'V';
  return {...source,test:false,units:mount==='MX'?key.w:1,mount,tileDepth:key.media?5:key.y===1&&model==='K270'?8.2:11.8};
}
const hebrew=Object.fromEntries([..."ERTYUIOPASDFGHJKL;ZXCVBNM,."].map((c,i)=>[c,'קראטוןםפשדגכעיחלךףזסבהנמצתץ'[i]]));
const arrows:Record<string,string>={'←':'L','↑':'Up','↓':'Dn','→':'R'};
export function legend(id:string,he:boolean){
  return (he&&hebrew[id])||arrows[id]||id.replace('Num ','').replace(' −','-').replace(' +','+');
}

// Pack rows conservatively on a 200 mm bed. Every key has its own welded STL.
export async function exportSet(board:Board,format:'stl'|'3mf',progress:(n:number)=>void) {
  const entries=Object.entries(board);
  if(!entries.length) throw Error('סט ריק');
  const files:Record<string,Uint8Array>={};
  const manifest:string[]=[];
  let plate=1,x=0,y=0, chunks:Uint8Array[]=[],parts:MeshPart3D[]=[];
  function dispose(){parts.forEach(p=>p.geometry.dispose());parts=[];}
  function flush(){
    const file='Keycaps-'+plate+'.'+format;
    if(format==='stl'){
      const bytes=new Uint8Array(84+chunks.reduce((n,c)=>n+c.length,0));
      new DataView(bytes.buffer).setUint32(80,(bytes.length-84)/50,true);
      let at=84;
      for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
      files[file]=bytes;
    } else files[file]=exportMultiColor3mf(parts,file);
    chunks=[];dispose();plate++;x=0;y=0;
  }
  try {
    for(const [i,[id,cap]] of entries.entries()){
      progress(i+1);
      await new Promise(resolve=>setTimeout(resolve,0));
      const width=cap.mount==='MX'&&cap.units>1?36:22;
      if(x+width>200){x=0;y+=22;}
      if(y+22>200 || (format==='3mf'&&parts.length>=72))flush();
      const dx=x+width/2,dy=y+11;
      const key=await buildKeycap(cap);
      manifest.push([plate,dx,dy,id,cap.mount].join('\t'));
      if(format==='stl'){
        try {
          const buf=exportBinaryStl(key);
          const view=new DataView(buf);
          for(let j=96;j<buf.byteLength;j+=50)for(let v=j;v<j+36;v+=12){
            view.setFloat32(v,view.getFloat32(v,true)+dx,true);
            view.setFloat32(v+4,view.getFloat32(v+4,true)+dy,true);
          }
          chunks.push(new Uint8Array(buf,84));
        } finally {key.forEach(p=>p.geometry.dispose());}
      } else key.forEach(p=>parts.push({...p,name:id+' '+p.name,geometry:p.geometry.translate(dx,dy,0)}));
      x+=width;
    }
    flush();
    const names=Object.keys(files);
    if(names.length===1) return {name:names[0],bytes:files[names[0]]};
    files['layout.tsv']=strToU8('Plate\tX\tY\tKey\tMount\n'+manifest.join('\n'));
    return {name:'Keycaps-'+format+'.zip',bytes:zipSync(files,{level:0})};
  } finally {dispose();}
}
