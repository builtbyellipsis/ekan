import { useState } from 'react';
import { inr, type ModelData } from './modelData';

export function EngineeringDetails({ data, selected, selectPart }: {
  data: ModelData;
  selected: string;
  selectPart: (id: string) => void;
}) {
  const [selectedOnly, setSelectedOnly] = useState(false);
  const logicalPart = data.components[selected];
  const nets = selectedOnly && selected ? data.nets.filter(net =>
    net.endpoints.some(endpoint => endpoint.component === selected)) : data.nets;
  return <section className="engineering-details" aria-labelledby="engineering-details-title">
    <h2 id="engineering-details-title">Engineering details</h2>
    <p>Virtual prototype. GPIO, supply ratings, mounting and physical performance require verification.</p>
    <details open>
      <summary>Proposed circuits</summary>
      <p>Wired nets are shown below. Select a terminal to inspect its assembly part. Unmapped terminals do not connect to a drawn wire.</p>
      <label><input type="checkbox" checked={selectedOnly} onChange={event => setSelectedOnly(event.target.checked)} /> Filter to selected component</label>
      {nets.length === 0 && <p>No wired connections for this selection.</p>}
      <div className="circuit-nets" aria-label="Logical wired nets">
        {nets.map(net => <article key={net.id} className="circuit-net">
          <h3>{net.id.replaceAll('_', ' ')}</h3>
          <p>{net.notes}</p>
          <div>{net.endpoints.map(endpoint => <button key={endpoint.component + '.' + endpoint.terminal}
            aria-pressed={selected === endpoint.component} onClick={() => selectPart(endpoint.component)}>
            {data.components[endpoint.component].name} · {endpoint.terminal}
          </button>)}</div>
        </article>)}
      </div>
    </details>
    <details open>
      <summary>Wireless data flow</summary>
      <ul aria-label="BLE links">{data.wireless.map(link => <li key={link.id}>
        <button onClick={() => selectPart(link.source)}>{data.components[link.source].name}</button>
        {' → ' + link.protocol + ' → '}
        <button onClick={() => selectPart(link.destination)}>{data.components[link.destination].name}</button>
        <p>{link.purpose}</p>
      </li>)}</ul>
      <p>The phone has its own battery, camera and IMU. Handset selection and mount geometry are deferred.</p>
      {logicalPart?.virtualOnly && <p aria-live="polite">{logicalPart.purpose}</p>}
    </details>
    <details open>
      <summary>Electronics budget · {inr(data.prices.items.reduce((sum, item) => sum + item.amount, 0))}</summary>
      <p>{data.prices.budgetNote}</p>
      <table><thead><tr><th scope="col">Component</th><th scope="col">Qty</th><th scope="col">Estimate</th></tr></thead>
        <tbody>{data.prices.items.map(item => <tr key={item.id}>
          <th scope="row">{item.name}</th><td>{item.quantity}</td><td>{inr(item.amount)}</td>
        </tr>)}</tbody>
      </table>
    </details>
    <details>
      <summary>Qualifications still required</summary>
      <ul>{data.releaseBlockers.map(note => <li key={note}>{note}</li>)}</ul>
    </details>
  </section>;
}
