import { useEffect, useMemo, useState } from 'react';
import { exportSet, fitKey, keyboard, legend, type Board, type Model } from '../lib/keyboard';
import { initialCap, theme, styles, type Cap } from '../lib/keycaps';
import { artFor, packs } from '../lib/keyArt';
import { downloadBinaryFile } from '../lib/download';
import { trackDownload } from '../lib/analytics';

const storage=(model:Model)=>'craftopen-keys-v1-'+model;
function read(model:Model):Board {
  try {
    const {items,art}=JSON.parse(localStorage.getItem(storage(model))||'{}');
    if(!items)return {};
    const parsed=JSON.parse(items,(key,value)=>key==='art'?art[value]:value);
    return Object.fromEntries(keyboard(model).filter(k=>parsed[k.id]?.style).map(k=>[k.id,parsed[k.id]]));
  } catch {return {};}
}
export function useKeyboard(model:Model) {
  const keys=useMemo(()=>keyboard(model),[model]);
  const [board,setBoard]=useState(()=>read(model));
  const [undo,setUndo]=useState<Board>();
  const [active,setActive]=useState(model==='MX'?'A':'F1');
  const key=keys.find(k=>k.id===active)!;
  const [p,set]=useState<Cap>(()=>board[active]??fitKey(model,key,model==='MX'?initialCap:{
    ...initialCap,art:artFor('גולגולת'),body:packs[0].body,face:packs[0].face,engraving:.36,inlay:true
  }));
  const [flip,setFlip]=useState(false);
  const [toast,setToast]=useState<string|null>(null);
  const [busy,setBusy]=useState('');
  const [saveError,setSaveError]=useState(false);
  const count=Object.keys(board).length;
  const tiles=Object.values(board).filter(c=>c.mount==='tile').length;
  useEffect(()=>{
    try {
      // Store one copy of a traced logo even when applied to every key.
      const art:Cap['art'][]=[];
      const items=JSON.stringify(board,(key,value)=>{
        if(key!=='art'||!value)return value;
        const id=art.indexOf(value);
        return id<0?art.push(value)-1:id;
      });
      localStorage.setItem(storage(model),JSON.stringify({items,art}));setSaveError(false);
    }
    catch {setSaveError(true);}
  },[board,model]);
  function update(patch:Partial<Cap>){set(prev=>({...prev,...patch}));setToast(null);}
  function selectKey(id:string){
    setActive(id);setFlip(false);setToast(null);
    set(board[id]??fitKey(model,keys.find(k=>k.id===id)!,p));
  }
  function commit(next:Board) {
    setUndo(board);setBoard(next);setToast(null);
    if(next[active]) {set(next[active]);setFlip(false);}
  }
  function apply(scope:string,pattern:string){
    const next={...board};
    let n=0;
    for(const k of keys){
      if(scope==='letters'&&!/^[A-Z]$/.test(k.id))continue;
      if(scope==='wasd'&&!['W','A','S','D'].includes(k.id))continue;
      if(scope==='row'&&k.y!==key.y)continue;
      if(scope==='pirates'&&!['F1','V','X'].includes(k.id))continue;
      const cap=fitKey(model,k,p);
      if(pattern==='he'||pattern==='en'){
        Object.assign(cap,{art:undefined,style:'text',label:legend(k.id,pattern==='he')});
      } else if(pattern==='animals'){
        Object.assign(cap,theme(styles[n%9]),{art:undefined});
      } else if(pattern!=='current') {
        const pack=packs[Number(pattern)];
        const name=scope==='pirates'?({'F1':'גולגולת','V':'ספינה','X':'אוצר'}[k.id]!):pack.names[n%pack.names.length];
        Object.assign(cap,{art:artFor(name),body:pack.body,face:name==='אוצר'?'#ff764c':pack.face});
        if(scope==='pirates')Object.assign(cap,{engraving:.36,inlay:true});
      }
      next[k.id]=cap;n++;
    }
    commit(next);setToast('עודכנו '+n+' מקשים בסט');
  }
  async function downloadSet(format:'stl'|'3mf'){
    const ordered=Object.fromEntries(keys.filter(k=>board[k.id]).map(k=>[k.id,board[k.id]]));
    try {
      const {bytes,name}=await exportSet(ordered,format,n=>setBusy('מכין '+n+' מתוך '+count));
      downloadBinaryFile(bytes,model+'-'+name,name.endsWith('.zip')?'application/zip':'application/octet-stream');
      trackDownload('3d-keycaps','set-'+format);
      setToast('הסט מוכן להדפסה · '+count+' חלקים');
    } catch {setToast('ייצוא הסט נכשל. נסו סמל פשוט יותר או סט קטן יותר.');}
    finally {setBusy('');}
  }
  return {keys,board,undo,active,key,p,flip,setFlip,toast,setToast,busy,count,tiles,saveError,update,selectKey,commit,apply,downloadSet};
}
