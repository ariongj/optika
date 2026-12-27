// Run with Node 24 from the storefront root. Use the real catalogue and builder;
// only the canvas paint calls are stubbed here. Shader and appearance checks require WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { Euler, Vector3 } from 'three';

// Each edge of a closed milled blank must border exactly two faces; a
// missing cap or crack in the seat can otherwise pass finite-mesh tests.
function inspectBlank(g,product) {
  const edge=new Map(), ix=g.index.array;
  for(let i=0;i<ix.length;i+=3) for(let j=0;j<3;j++){
    const a=ix[i+j],b=ix[i+(j+1)%3];
    const k=Math.min(a,b)*65536+Math.max(a,b);
    edge.set(k,(edge.get(k)??0)+1);
  }
  assert.ok([...edge.values()].every(n=>n===2),product+' open front');
}

test('every photographed frame builds a finite 3D mesh and retains product identity',async () => {
  const server = await createServer({ cacheDir: 'node_modules/.vite-sun-test', optimizeDeps:{noDiscovery:true}, server:{ middlewareMode:true, hmr:false, watch:null }, appType:'custom', logLevel:'error' });
  const oldDocument = globalThis.document;
  try {
    const { buildProducts } = await server.ssrLoadModule('/src/data/catalog.ts');
    const { resolveTryOnFrame, colorOption, lookFor } = await server.ssrLoadModule('/src/site/tryon/frames.ts');
    const { sunProfile } = await server.ssrLoadModule('/src/site/tryon/sunProfile.ts');
    const { createGlassesModel } = await server.ssrLoadModule('/src/site/tryon/renderer.ts');
    const { silhouette,orbitFit } = await server.ssrLoadModule('/src/site/tryon/studio.ts');
    const { shot,shotRoll } = await server.ssrLoadModule('/src/site/tryon/catalogueShot.ts');
    const paint = new Proxy({}, { get: () => () => paint });
    globalThis.document = {createElement: () => ({getContext: () => paint})};
    const ids = new Set();
    const transfers = new Set();
    const expected = {
      9: ['oval-rivet','temple-emblem','lens-etching'],
      11: ['forged-saddle','saddle-screw','clear-pad','swept-pad-arm','temple-collar'],
      13: ['wrapped-hinge-inlay','temple-reinforcement'],
      16: ['wrapped-hinge-inlay','lens-transfer-link'],
      18: ['temple-ax-print','lens-transfer-ax'],
      19: ['temple-reinforcement','temple-pin','lens-transfer-link'],
      33: ['brow-rail','crystal-liner','saddle-clamp','rolled-lug','pad-insert'],
      21: ['temple-reinforcement','lens-transfer-ax'],
      35: ['hinge-elbow','lens-transfer-vogue'],
      42: ['kite-inlay'],
      48: ['inset-bridge-end','hinge-tab'],
      68: ['trefoil','lens-transfer-link'],
      69: ['lens-transfer-polo','pad-wire'],
      81: ['lens-transfer-cross'],
      93: ['moulded-nose-rest'],
      99: ['hinge-band','temple-ribbed-jacket'],
      101: ['brow-rail','shield-centre-support','lens-transfer-wings','lens-etching'],
    };
    let optical = 0;
    for (const product of buildProducts().filter(p => p.status === 'active')) {
      const frame = resolveTryOnFrame(product);
      if (!frame) continue;
      const colour = colorOption(product)?.values[0]?.id;
      const sun = sunProfile(product,frame,colour);
      if (frame.kind === 'sun') {
        assert.ok(sun,product.id);
        assert.ok(product.id.endsWith('-d'+String(sun.id).padStart(3,'0')),product.id);
        ids.add(sun.id);
        assert.equal(sunProfile(product,frame,'additional-swatch'),undefined);
        assert.equal(sunProfile({...product,id:'cms-new-d001'},frame,colour),undefined);
        assert.ok(sun.dims.lensHeight >= 25 && sun.dims.lensHeight <= 60);
      } else {
        assert.equal(sun,undefined);
        optical++;
        if (optical > 3) continue;
      }
      const root = createGlassesModel({...frame,sun,dims:sun?.dims??frame,look:sun?.look??lookFor(product,frame,colour)});
      assert.ok(root.userData.occluder);
      root.updateMatrixWorld(true);
      if(sun) {
        const hull=silhouette(root);
        const angles=[-1.57,0,.49,1.23,2.4,3.14].map(yaw=>[yaw,yaw===0?0:.19]);
        if ([11,13,16,18,19,33].includes(sun.id)) {
          const [yaw,pitch]=shot(sun.id);
          assert.ok(pitch>.12 && (sun.id===11 ? yaw>.4 : yaw===0),product.id+' wrong opening angle');
          assert.ok(shot(sun.id,1)[0]>.4,product.id+' expected an oblique second view');
          angles.push(shot(sun.id),shot(sun.id,1));
          if (sun.id===11 || sun.id===18) angles.push(shot(sun.id,2));
        }
        for(const aspect of [1.23,1.75,2.36]) for(const [yaw,pitch] of angles) {
          const roll=shotRoll(sun.id,yaw);
          const fit=orbitFit(hull,yaw,pitch,aspect,1,10.5,roll);
          const pts=hull.map(p=>p.clone().applyEuler(new Euler(pitch,yaw,0,'YXZ')).applyAxisAngle(new Vector3(0,0,1),roll));
          const front=Math.max(...pts.map(p=>p.z));
          for(const p of pts) {
            const f=fit.scale/(1+(front-p.z)*fit.scale/10.5);
            assert.ok(Math.abs(p.x-fit.center.x)*f<aspect*.96 && Math.abs(p.y-fit.center.y)*f<.88,product.id+' cropped');
          }
        }
      }
      let lenses = 0, triangles = 0;
      root.traverse(m => {
        if (!m.isMesh) return;
        const g = m.geometry;
        if(m.name.startsWith('lens-transfer-')) transfers.add(sun.id);
        if(m.name==='milled-acetate-front' || m.name==='brow-cap') inspectBlank(g,product.id);
        triangles += (g.index?.count ?? g.attributes.position.count)/3;
        for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),product.id);
        if (m.name === 'curved-sun-lens') {
          assert.ok(m.userData.flatLens && m.material.transparent);
          g.computeBoundingBox();
          assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>2,product.id);
          lenses++;
        }
        g.dispose();
        m.material.dispose();
      });
      if (sun) {
        assert.equal(lenses,sun.id===101?1:2);
        for(const name of expected[sun.id]??[]) assert.ok(root.getObjectByName(name), product.id+' missing '+name);
        if(sun.id===93) assert.equal(root.getObjectByName('nose-pad'),undefined);
        if(sun.id===1) assert.equal(root.getObjectByName('temple-emblem'),undefined);
        if([44,68,69].includes(sun.id)) {
          let laminate=false;
          root.traverse(o=>{if(o.material?.map?.image?.width===256) laminate=true;});
          assert.ok(laminate,product.id+' missing patterned acetate');
        }
        assert.ok(root.getObjectByName('temple-left') && root.getObjectByName('temple-right'));
        assert.ok(triangles<45000,product.id+' '+triangles);
      }
    }
    assert.equal(ids.size,102);
    assert.equal(transfers.size,61);
    assert.ok(optical>=237);
  } finally {
    globalThis.document = oldDocument;
    await server.close();
  }
});
