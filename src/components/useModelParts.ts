import { useEffect, useState } from 'react';
import type { MeshPart3D } from '../lib/export3d';
import { disposeParts } from '../lib/svgToThreeShapes';

const empty: MeshPart3D[] = [];

/** Keep the current view during edits, but never download a previous configuration. */
export function useModelParts<T>(input: T | null, build: (input: T) => Promise<MeshPart3D[]>) {
  const [model, setModel] = useState<{ input: T; parts: MeshPart3D[]; error?: string }>();
  useEffect(() => {
    if (input === null) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const parts = await build(input);
        if (active) setModel({ input, parts });
        else disposeParts(parts);
      } catch (error) {
        console.error(error);
        if (active) setModel({ input, parts: [], error: 'יצירת המודל נכשלה. בדקו את המידות ואת הגופן ונסו שוב.' });
      }
    }, 100);
    return () => { active = false; window.clearTimeout(timer); };
  }, [input, build]);
  useEffect(() => () => { if (model) disposeParts(model.parts); }, [model]);
  const current = input !== null && model?.input === input;
  return {
    builtFor: model?.input,
    parts: model?.parts ?? empty,
    ready: current && !!model?.parts.length,
    error: current ? model?.error : undefined,
  };
}
