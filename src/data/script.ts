import raw from './script.json';

export type SceneData = (typeof raw.scenes)[number] & Record<string, unknown>;
export const SCRIPT = raw;
export const FPS = raw.meta.fps;

export const getScene = (id: string): SceneData => {
  const s = raw.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`scene not found: ${id}`);
  return s as SceneData;
};
export const sceneFrames = (id: string) => Math.round(getScene(id).duration_s * FPS);
