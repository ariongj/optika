// Build an offline comparison of catalogue photography and the actual try-on renderer.
// Usage: node scripts/preview-sun.mjs <destination.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import contours from '../src/site/tryon/sunContours.json' with { type:'json' };

export async function buildComparison(file) {
if (!file?.endsWith('.html')) throw new Error('Choose a new .html file');
const catalogue = readFileSync('src/data/frames.ts','utf8').split('\n');
const rows = Object.entries(contours).map(([key,[id]])=>{
  const slug = key.slice(2);
  const info = catalogue.find(l=>l.includes("slug: '"+slug+"'"));
  const label = info.match(/brand: "([^"]+)"/)?.[1] ?? 'Miftari Vision';
  const model = info.match(/model: "([^"]+)"/)?.[1] ?? info.match(/shape: '([^']+)'/)[1];
  const photos = Array.from({length:Number(info.match(/images: (\d+)/)[1])},(_,i)=>
    'data:image/webp;base64,'+readFileSync('public/images/p/'+slug+'-'+(i+1)+'-sm.webp','base64'));
  return {id,key,label:label+' · '+model,photos};
});
const result = await build({
  configFile:false,logLevel:'warn',publicDir:false,
  build:{ write:false,lib:{ entry:'scripts/view-sun.ts',name:'OptikaPreview',formats:['iife'] },minify:true },
});
const code = (Array.isArray(result)?result[0]:result).output.find(a=>a.type==='chunk').code;
const template = readFileSync('scripts/view-sun.html','utf8');
writeFileSync(file,template.replace('<!--bundle-->',()=>'<script>const items='+JSON.stringify(rows).replaceAll('<','\\u003c')+';'+code.replace(/<\/script/gi,'<\\/script')+'</script>'),{flag:'wx'});
console.log('Wrote',file,rows.length,'styles',rows.flatMap(r=>r.photos).length,'photographs');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildComparison(process.argv[2]);
}
