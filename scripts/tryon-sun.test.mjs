// Run with Node 24 from the storefront root. Use the real catalogue and builder;
// only the canvas paint calls are stubbed here. Shader and appearance checks require WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('every photographed frame builds a finite 3D mesh and retains product identity',async () => {
  const server = await createServer({ cacheDir: 'node_modules/.vite-sun-test', optimizeDeps:{noDiscovery:true}, server:{ middlewareMode:true, hmr:false, watch:null }, appType:'custom', logLevel:'error' });
  const oldDocument = globalThis.document;
  try {
    const { buildProducts } = await server.ssrLoadModule('/src/data/catalog.ts');
    const { resolveTryOnFrame, colorOption, lookFor } = await server.ssrLoadModule('/src/site/tryon/frames.ts');
    const { sunProfile } = await server.ssrLoadModule('/src/site/tryon/sunProfile.ts');
    const { createGlassesModel } = await server.ssrLoadModule('/src/site/tryon/renderer.ts');
    const paint = new Proxy({}, { get: () => () => paint });
    globalThis.document = {createElement: () => ({getContext: () => paint})};
    const ids = new Set();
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
      let lenses = 0, triangles = 0;
      root.traverse(m => {
        if (!m.isMesh) return;
        const g = m.geometry;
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
        assert.ok(root.getObjectByName('temple-left') && root.getObjectByName('temple-right'));
        assert.ok(triangles<45000,product.id+' '+triangles);
      }
    }
    assert.equal(ids.size,102);
    assert.ok(optical>=237);
  } finally {
    globalThis.document = oldDocument;
    await server.close();
  }
});
