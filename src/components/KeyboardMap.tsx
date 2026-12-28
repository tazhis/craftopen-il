import type { Board, keyboard } from '../lib/keyboard';
import { designs, type Cap } from '../lib/keycaps';
import type { Vec2 } from 'manifold-3d';
import { useMemo } from 'react';

export function IconArt({paths}:{paths:Vec2[][]}) {
  const {view,d}=useMemo(()=>{
    const points=paths.flat();
    const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);
    const x=Math.min(...xs),y=Math.min(...ys);
    return {view:[x,y,Math.max(...xs)-x,Math.max(...ys)-y].join(' '),
      d:paths.map(line=>'M'+line.join('L')+'Z').join('')};
  },[paths]);
  return <svg aria-hidden viewBox={view} className="h-full w-full"><path d={d} fillRule="evenodd" fill="currentColor"/></svg>;
}
const glyphs:Record<keyof typeof designs,string>={
 cat:'🐱',panda:'🐼',frog:'🐸',bunny:'🐰',bear:'🐻',pig:'🐷',dog:'🐶',fox:'🦊',paw:'🐾',mushroom:'🍄',
 ghost:'👻',star:'★',heart:'♥',game:'🎮',smile:'☺',blank:'',text:''
};
export const caption=(p:Cap)=>p.art?.name??(p.style==='text'?p.label:designs[p.style]);
export function KeyboardMap({keys,board,active,onSelect}:{
  keys:ReturnType<typeof keyboard>;board:Board;active:string;onSelect:(id:string)=>void;
}) {
  const offset=keys[0].media?0:1;
  return <div className="overflow-x-auto rounded-xl bg-slate-900 p-2 shadow-inner" dir="ltr">
    <div className="grid min-w-[710px] gap-y-1" style={{gridTemplateColumns:'repeat(90, minmax(0,1fr))',gridAutoRows:'clamp(28px, 3.7vh, 40px)'}}>
      {keys.map(({id,x,y,w,h})=>{
        const p=board[id], label=id.replace('Num ','');
        return <button key={id} type="button" aria-label={id} title={id+(p?' · '+caption(p):'')}
          aria-pressed={active===id} onClick={()=>onSelect(id)}
          style={{gridColumn:(x*4+1)+' / span '+w*4,gridRow:(y+1-offset)+' / span '+h,background:p?.body}}
          className={'relative mx-[1.5px] flex cursor-pointer items-center justify-center rounded-[5px] border border-white/15 bg-slate-700 font-bold text-white shadow-[inset_0_-3px_0_#0004] hover:brightness-125 '+
          (active===id?'ring-2 ring-orange-400 z-10 ':'')+(label.length>3?'text-[8px]':'text-[10px]')}>
          {p?<span className="flex h-full max-w-full items-center justify-center p-1" style={{color:p.face}}>
            {p.art?<IconArt paths={p.art.paths}/>:p.style==='text'?<span className="truncate text-[10px]">{p.label}</span>:<span className="text-sm">{glyphs[p.style]}</span>}
          </span>:label}
          {p&&<span className={'absolute right-0.5 top-0.5 size-1.5 rounded-full '+(p.mount==='tile'?'bg-orange-400':'bg-brand-400')}/>}
        </button>;
      })}
    </div>
  </div>;
}
