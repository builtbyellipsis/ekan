export interface AssemblyPart {
  id: string;
  name: string;
  zone: string;
  shell: boolean;
  assembledPosition: number[];
  explodeOffset: number[];
  boundsMeters: number[][];
}

interface ComponentDetails {
  name: string;
  purpose: string;
  terminalStatus?: string;
  virtualOnly?: boolean;
}

export interface Endpoint { component: string; terminal: string }
export interface Net {
  id: string;
  category: string;
  endpoints: Endpoint[];
  notes: string;
}
export interface Connection {
  id: string;
  source: string;
  destination: string;
  protocol: string;
  purpose: string;
}
export interface Feature {
  id: number;
  name: string;
  description: string;
  components: string[];
}
export interface BudgetItem {
  id: string;
  name: string;
  quantity: number;
  amount: number;
  members: string[];
}
export interface ModelData {
  assembly: Record<string, AssemblyPart>;
  components: Record<string, ComponentDetails>;
  nets: Net[];
  wireless: Connection[];
  features: Feature[];
  releaseBlockers: string[];
  prices: { budgetNote: string; items: BudgetItem[] };
}

export const inr = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

async function load(name: string) {
  const response = await fetch('/engineering/' + name);
  if (!response.ok) throw new Error(name + ' unavailable');
  return response.json();
}

let dataPromise: Promise<ModelData> | undefined;
export function loadModelData(): Promise<ModelData> {
  return dataPromise ??= Promise.all(['assembly.json', 'netlist.json', 'prices.json'].map(load))
    .then(([assembly, netlist, prices]) => ({ ...netlist, assembly, prices }))
    .catch(error => {
      dataPromise = undefined;
      throw error;
    });
}

export function partName(part: AssemblyPart) {
  return part.name.replace(/\s*·.*$/, '');
}
