import { createTryOnRenderer } from '../src/site/tryon/renderer';
import { sunProfile } from '../src/site/tryon/sunProfile';
import type { TryOnFrame } from '../src/site/tryon/frames';
import type { Product } from '../src/lib/types';

declare const items: { id:number; key:string; label:string; photos:string[] }[];
const el = (id:string) => document.getElementById(id)!;
const stage = el('stage');
const selector = el('models') as HTMLSelectElement;
items.forEach(({id,label},i)=>selector.add(new Option('D'+String(id).padStart(3,'0')+'  '+label,String(i))));
let selected = items.findIndex(it=>it.id===9), photo = 0;
function showPhoto(){
  const row = items[selected];
  (el('photo') as HTMLImageElement).src = row.photos[photo];
  el('change').textContent = 'Photo '+(photo+1)+' / '+row.photos.length+'  →';
  el('change').hidden = row.photos.length===1;
}
function choose(){
  selector.selectedIndex=selected;
  photo=0;
  showPhoto();
  const row = items[selected];
  el('title').textContent = row.label;
  const link = el('try') as HTMLAnchorElement;
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    link.href = './provo-virtualisht/?produkt=' + encodeURIComponent(row.key.slice(2));
    link.hidden = false;
  }
  const sun = sunProfile({id:row.key,specs:[]} as Product,{kind:'sun',templeLength:142} as TryOnFrame)!;
  return {sun,look:sun.look,dims:sun.dims,shape:'square' as const,build:'acetate' as const};
}
const engine = createTryOnRenderer(stage,choose());
engine.setMode('viewer');
engine.setViewerAngle(.58,.23);
function change(i:number){
  selected=(i+items.length)%items.length;
  engine.setFrame(choose());
}
let spin=false;
function toggle(on=false){
  spin=on;
  engine.setAutoRotate(spin);
  el('spin').setAttribute('aria-pressed',String(spin));
}
el('spin').onclick=()=>toggle(!spin);
el('prev').onclick=()=>change(selected-1);
el('next').onclick=()=>change(selected+1);
selector.onchange=()=>change(selector.selectedIndex);
el('change').onclick=()=>{photo=(photo+1)%items[selected].photos.length;showPhoto()};
el('front').onclick=()=>{toggle();engine.setViewerAngle(0)};
el('angle').onclick=()=>{toggle();engine.setViewerAngle(.58,.23)};
el('side').onclick=()=>{toggle();engine.setViewerAngle(-Math.PI/2)};
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);toggle()};
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)) engine.rotateViewer(e.movementX*.011,e.movementY*.011)};
stage.onkeydown=e=>{
  if (!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  toggle();
  engine.rotateViewer(e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0,e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0);
};
