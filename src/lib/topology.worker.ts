import init from 'manifold-3d';
import wasm from 'manifold-3d/manifold.wasm?url';
import { generateTopology, modelData, sectionAt } from './topologyMesh';
import type { Settings } from './topology';

const ready = init({ locateFile: () => wasm }).then(api => { api.setup(); return api; });
let current: ReturnType<typeof generateTopology> | undefined;
self.onmessage = async ({data}: MessageEvent<{settings?: Settings; portion: number}>) => {
  try {
    const api = await ready;
    if (data.settings) {
      current = generateTopology(api, data.settings);
      const model = modelData(current);
      self.postMessage({model}, {transfer:[model.positions.buffer, model.indices.buffer]});
    }
    if (current) self.postMessage({section:sectionAt(current.result,data.portion)});
  } catch (e) {
    const message = e instanceof Error && /[א-ת]/.test(e.message) ? e.message :
      'לא ניתן לבנות את הדגם. נסו להגדיל מילוי או להקטין את מספר התאים.';
    self.postMessage({error:message});
  }
};
