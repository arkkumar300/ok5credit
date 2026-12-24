import React from 'react';

import {
  Choices,
  Day,
} from './stockUI';

import {
  periods,
  movementTypes,
} from './stockOptions';

// ============================================
// STOCK HISTORY DATE FILTER
// ============================================

export function Dates({
  filter,
  patch,
}) {
  return (
    <>
      {/* DATE RANGE */}

      <Choices
        label="Date range"
        options={periods}
        value={filter.period}
        set={(period) =>
          patch({ period })
        }
      />

      {/* CUSTOM DATE RANGE */}

      {filter.period === 'Custom' && (
        <>
          <Day
            label="From"
            value={filter.from}
            set={(from) =>
              patch({ from })
            }
          />

          <Day
            label="To"
            value={filter.to}
            set={(to) =>
              patch({ to })
            }
          />
        </>
      )}

      {/* TRANSACTION TYPE */}

      <Choices
        label="Movement type"
        options={movementTypes}
        value={filter.kind}
        set={(kind) =>
          patch({ kind })
        }
      />
    </>
  );
}