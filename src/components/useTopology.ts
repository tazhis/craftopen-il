import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ModelData, SectionData, Settings } from '../lib/topology';

interface Draft {
  settings: Settings;
  geometry: THREE.BufferGeometry;
  model: ModelData;
}

export function useTopology(settings: Settings, color: string, portion: number) {
  const [draft, setDraft] = useState<Draft>();
  const [failure, setFailure] = useState<{ settings: Settings; message: string }>();
  const [cut, setCut] = useState<{ settings: Settings; section: SectionData }>();
  const worker = useRef<Worker | null>(null);
  const slice = useRef(portion);
  useEffect(() => {
    slice.current = portion;
    const timer = setTimeout(() => worker.current?.postMessage({portion}), 65);
    return () => clearTimeout(timer);
  }, [portion]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const job = new Worker(new URL('../lib/topology.worker.ts', import.meta.url), {type:'module'});
      worker.current = job;
      job.onerror = () => setFailure({settings, message:'טעינת מנוע החישוב נכשלה. רעננו את הדף ונסו שוב.'});
      job.onmessage = ({data}: MessageEvent<{model?: ModelData; section?: SectionData; error?: string}>) => {
        if (job !== worker.current) return;
        if (data.error) setFailure({ settings, message:data.error });
        if (data.model) {
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.BufferAttribute(data.model.positions, 3));
          geometry.setIndex(new THREE.BufferAttribute(data.model.indices, 1));
          if (settings.mode === 'lattice') geometry.computeVertexNormals();
          // A non-indexed copy keeps the flat faces of extruded struts visually crisp.
          if (settings.mode === 'truss') {
            const flat = geometry.toNonIndexed();
            flat.computeVertexNormals();
            geometry.dispose();
            setDraft({ settings, geometry:flat, model:data.model });
          } else setDraft({ settings, geometry, model:data.model });
        }
        if (data.section) setCut({ settings, section:data.section });
      };
      job.postMessage({ settings, portion:slice.current });
    }, 220);
    return () => {
      clearTimeout(timer);
      worker.current?.terminate();
      worker.current = null;
    };
  }, [settings]);

  useEffect(() => () => draft?.geometry.dispose(), [draft]);
  const parts = useMemo(() => draft ? [{
    geometry:draft.geometry, name:'Topology', colorHex:color,
  }] : [], [color, draft]);
  const error = failure?.settings===settings ? failure.message : undefined;
  const current = draft?.settings===settings && !error;
  const section = cut?.settings===settings && cut.section.portion===portion ? cut.section : undefined;
  return { parts, error, section, model: current ? draft.model : undefined };
}
