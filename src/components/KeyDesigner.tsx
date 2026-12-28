import { useEffect, useState } from 'react';
import { Dices, ImagePlus } from 'lucide-react';
import { Slider3D } from './Studio3DControls';
import { IconArt } from './KeyboardMap';
import { artFor, packs, traceImage, traceSymbol } from '../lib/keyArt';
import { designs, styles, theme, type Cap } from '../lib/keycaps';

export const option=(active=false)=>'cursor-pointer rounded-lg border py-2 px-2 text-xs font-bold transition disabled:opacity-50 disabled:cursor-default '+
  (active?'border-slate-900 text-white bg-slate-900':'bg-white text-slate-700 border-slate-200 hover:border-brand-600');
const groups=['חיות','סמלים','אישי',...packs.map(pack=>pack.title),'תמונה'];
const colors={body:'גוף',face:'עיצוב',accent:'הדגשה',ink:'פרטים'};
const groupOf=(index:number)=>index<9?0:index<15?1:2;
type Props={p:Cap;update:(patch:Partial<Cap>)=>void};

function Upload({update}:Pick<Props,'update'>){
  const [symbol,setSymbol]=useState('');
  const [image,setImage]=useState<HTMLImageElement>();
  const [threshold,setThreshold]=useState(150);
  const [invert,setInvert]=useState(false);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  async function load(file:File){
    if(file.size>8*1024*1024){setError('בחרו תמונה עד 8 מגה־בייט');return;}
    const img=new Image(),url=URL.createObjectURL(file);
    setLoading(true);setImage(undefined);
    try{
      img.src=url;
      await img.decode();
      if(!img.naturalWidth||!img.naturalHeight)throw Error();
      setImage(img);
    }catch{setError('לא ניתן לקרוא את התמונה');}
    finally{URL.revokeObjectURL(url);setLoading(false);}
  }
  useEffect(()=>{
    if(!image)return;
    try {
      update({art:{name:'תמונה',paths:traceImage(image,threshold,invert)}});
      setError('');
    } catch {setError('הסמל לא נקלט. התצוגה וההורדה נשארו בעיצוב הקודם. נסו לשנות סף או לבחור איור פשוט יותר.');}
  },[image,threshold,invert]);
  return <div className="space-y-3 rounded-lg bg-slate-50 p-3">
    <form className="flex gap-2" onSubmit={e=>{
      e.preventDefault();
      try{
        const paths=traceSymbol(symbol.trim());
        setImage(undefined);setError('');update({art:{name:'סמל אישי',paths}});
      }catch{setError('הסמל לא נקלט. נסו תו אחר.');}
    }}>
      <input className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2" dir="auto"
        value={symbol} onChange={e=>setSymbol(e.target.value)} placeholder="סמל משלכם, למשל ♥" maxLength={12}/>
      <button className={option()} disabled={!symbol.trim()}>שימוש בסמל</button>
    </form>
    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-600 p-4 font-bold text-brand-800">
      <ImagePlus size={18}/> {loading?'טוען…':'בחירת PNG, JPG או SVG'}
      <input type="file" className="sr-only" disabled={loading} accept="image/png,image/jpeg,image/svg+xml" onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';if(file)void load(file);
      }}/>
    </label>
    <p>בחרו סמל כהה על רקע בהיר או שקוף. העיבוד מקומי בדפדפן.</p>
    {image&&<>
      <Slider3D label="סף כהות" value={threshold} min={5} max={250} onChange={setThreshold}/>
      <label><input type="checkbox" checked={invert} onChange={e=>setInvert(e.target.checked)}/> היפוך בהיר וכהה</label>
    </>}
    {error&&<p role="alert" className="text-red-700">{error}</p>}
  </div>;
}
export function KeyDesigner({p,update}:Props){
  const [upload,setUpload]=useState(false);
  const packIndex=packs.findIndex(pack=>pack.names.includes(p.art?.name??''));
  const group=upload||p.art&&packIndex<0?7:p.art?packIndex+3:groupOf(styles.indexOf(p.style));
  const blank=!p.art&&p.style==='blank';
  const select=(i:number)=>{setUpload(false);update({...theme(styles[i]),art:undefined});};
  function icon(index:number,name:string) {
    setUpload(false);
    const {body,face}=packs[index];
    update({art:artFor(name),body,face:name==='אוצר'?'#ff764c':face});
  }
  const card=(active:boolean)=>'flex cursor-pointer flex-col items-center rounded-xl border py-1 text-[11px] font-bold hover:border-brand-600 '+
    (active?'border-brand-700 bg-brand-50 text-brand-800 ring-1 ring-brand-700':'border-slate-200 bg-slate-50');
  return <>
    <div className="flex items-center justify-between">
      <strong className="text-sm">עיצוב המקש</strong>
      <button className="flex cursor-pointer items-center gap-1 font-bold text-brand-700" onClick={()=>{
        const n=Math.floor(Math.random()*33);
        if(n<15) select(n);
        else {const name=packs.flatMap(pack=>pack.names)[n-15];icon(packs.findIndex(pack=>pack.names.includes(name)),name);}
      }}><Dices size={16}/> הפתע אותי</button>
    </div>
    <div className="grid grid-cols-4 gap-1">
      {groups.map((name,i)=><button key={name} className={option(group===i)} aria-pressed={group===i}
        onClick={()=>{if(i===7)setUpload(true);else if(i<3)select([0,9,15][i]);else icon(i-3,packs[i-3].names[0]);}}>{name}</button>)}
    </div>
    {group===7?<Upload update={update}/>:<div className="grid grid-cols-3 gap-1.5">
      {styles.map((style,i)=>groupOf(i)===group&&<button key={style} aria-pressed={style===p.style}
        className={card(style===p.style)} onClick={()=>select(i)}>
        <img className="h-12 w-full object-contain" src={'./samples/capsart-'+i+'.webp'} alt=""/>{designs[style]}
      </button>)}
      {packs[group-3]?.names.map(name=><button key={name} className={card(name===p.art?.name)} onClick={()=>icon(group-3,name)}>
        <span className="my-1 h-11 w-14 rounded-lg p-1.5" style={{background:packs[group-3].body,color:packs[group-3].face}}>
          <IconArt paths={artFor(name).paths}/>
        </span>{name}</button>)}
    </div>}
    {group===2&&p.style==='text'&&<label className="block font-bold">כיתוב קצר בעברית או באנגלית
      <input dir="auto" className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-base" value={p.label}
        maxLength={10} onChange={e=>update({label:e.target.value})} placeholder="א"/>
    </label>}
    {!blank&&<div className="grid grid-cols-3 gap-1">
      <button className={option(!p.engraving)} onClick={()=>update({engraving:0})}>הבלטה</button>
      <button className={option(!!p.engraving&&!p.inlay)} onClick={()=>update({engraving:p.engraving||.36,inlay:false})}>חריטה</button>
      <button className={option(!!p.engraving&&!!p.inlay)} onClick={()=>update({engraving:p.engraving||.36,inlay:true})}>חריטה בצבע</button>
    </div>}
    <div className="flex gap-2">
      {(Object.keys(colors) as Array<keyof typeof colors>).slice(0,blank||p.engraving&&!p.inlay?1:p.engraving||p.art||p.style==='text'?2:['heart','paw'].includes(p.style)?3:4).map(key=>
        <label key={key} className="flex flex-1 flex-col gap-1 text-center font-semibold">
          <input type="color" className="h-8 w-full cursor-pointer" value={p[key]} onChange={e=>update({[key]:e.target.value})}/>{colors[key]}
        </label>)}
    </div>
    {blank?p.mount==='MX'&&<Slider3D label="עומק השקע" value={p.dish} min={0} max={.8} step={.1} unit="מ״מ" onChange={dish=>update({dish})}/>:<>
      <Slider3D label="גודל העיצוב" value={p.scale} min={35} max={100} unit="%" onChange={scale=>update({scale})}/>
      {p.engraving?<Slider3D label="עומק החריטה" value={p.engraving} min={.2} max={.6} step={.02} unit="מ״מ" onChange={engraving=>update({engraving})}/>:
        <Slider3D label="גובה התבליט" value={p.relief} min={45} max={140} step={5} unit="%" onChange={relief=>update({relief})}/>}
    </>}
  </>;
}
