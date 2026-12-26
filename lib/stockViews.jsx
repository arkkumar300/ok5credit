// stockViews.js  (unchanged)
import React from 'react';
import { Choices, Day } from './stockUI';
import { periods, movementTypes } from './stockOptions';

export function Dates({ filter, patch }) {
  return (
    <>
      <Choices label="Date range" options={periods} value={filter.period} set={(period) => patch({ period })} />
      {filter.period === 'Custom' && (
        <>
          <Day label="From" value={filter.from} set={(from) => patch({ from })} />
          <Day label="To" value={filter.to} set={(to) => patch({ to })} />
        </>
      )}
      <Choices label="Movement type" options={movementTypes} value={filter.kind} set={(kind) => patch({ kind })} />
    </>
  );
}