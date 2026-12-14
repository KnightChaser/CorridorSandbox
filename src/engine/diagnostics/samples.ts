// Only allocated by the development stress harness. All timings are CPU wall ms.
export function createSamples() {
  return {
    frame: [] as number[],
    submit: [] as number[],
    hud: [] as number[],
    step: [] as number[],
    world: [] as number[],
    contacts: [] as number[],
    mutations: [] as number[],
    sync: [] as number[],
    calls: [] as number[],
    triangles: [] as number[],
  };
}

export type Samples = ReturnType<typeof createSamples>;
