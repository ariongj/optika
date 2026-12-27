import * as THREE from 'three';

// Contrasting hand-laminated acetate in the D044, D068 and D069 fronts.
// Generate in material coordinates once, not a photograph over the glass.
export function laminate(id:number){
  const size=256;
  const data=new Uint8Array(size*size*4);
  const cells=new Float32Array(64*64);
  let seed=317*id;
  for(let i=0;i<cells.length;i++){
    seed=(seed*16807)%2147483647;
    cells[i]=seed/2147483647;
  }
  function noise(x:number,y:number,freq:number){
    const u=x*freq,v=y*freq;
    const i=Math.floor(u),j=Math.floor(v);
    const a=THREE.MathUtils.smoothstep(u-i,0,1),b=THREE.MathUtils.smoothstep(v-j,0,1);
    const row=(k:number)=>THREE.MathUtils.lerp(cells[(k&(freq-1))*64+(i&(freq-1))],cells[(k&(freq-1))*64+((i+1)&(freq-1))],a);
    return THREE.MathUtils.lerp(row(j),row(j+1),b);
  }
  const palette=(id===68?['#121319','#5b5b4f','#b8b496','#1f4270','#7c99c0','#302c31','#9c947f']:
    id===69?['#111015','#19161f','#433f44','#a19b96','#e5e5e0','#fefefe']:
    ['#380615','#55071c','#a52943','#d65b74','#ffc6ca']).map(s=>new THREE.Color(s).convertLinearToSRGB());
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const warp=noise(u,v,4)*.08+noise(u,v,16)*.016;
    const vein=id===69
      ? (noise(u+warp,v,16)*.79+noise(u,v,32)*.21-.5)*2+.5
      : noise(u*.24,v+warp,16)*.75+noise(u*.16,v+warp*.7,32)*.25;
    const f=THREE.MathUtils.clamp(vein*(palette.length-1),0,palette.length-1.001);
    const idx=Math.floor(f);
    const c=palette[idx].clone().lerp(palette[idx+1],f-idx);
    const at=(y*size+x)*4;
    data[at]=255*c.r;data[at+1]=255*c.g;data[at+2]=255*c.b;data[at+3]=255;
  }
  const map=new THREE.DataTexture(data,size,size);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
