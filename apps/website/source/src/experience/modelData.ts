export interface AssemblyPart {
  id: string; name: string; zone: string; shell: boolean;
  assembledPosition: number[]; explodeOffset: number[]; boundsMeters: number[][];
}
export interface ModelData {
  assembly: Record<string, AssemblyPart>;
  components: Record<string, { name: string; purpose: string }>;
}
let dataPromise: Promise<ModelData> | undefined;
export function loadModelData() {
  return dataPromise ??= Promise.all([
    fetch('/engineering/assembly.json').then(r => { if (!r.ok) throw new Error('Assembly unavailable'); return r.json(); }),
    fetch('/engineering/netlist.json').then(r => { if (!r.ok) throw new Error('Component data unavailable'); return r.json(); }),
  ]).then(([assembly, netlist]) => ({ assembly, components: netlist.components }));
}
export function partName(part: AssemblyPart) {
  return part.name.replace(/\s*·.*$/, '').replace('Protected dual-output power bank', 'Dual-output power bank');
}
