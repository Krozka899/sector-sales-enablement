# Sector Sales Enablement — Opportunity Navigator

A privacy-first React + Vite prototype that guides an opportunity from Sales discovery through Presales to a Delivery handover, using structured selections only (no customer names or free text).

## Journey

Explore → Discover → Shape → Prepare → Qualify (Sales) → Presales → Delivery

## Handover gates

Each handover moves through **Draft → Submitted → Accepted**, or **Returned** with structured reasons that link back to the stage to strengthen.

| Gate | Submitted by | Accepted by | Submit blocked when |
| --- | --- | --- | --- |
| Sales → Presales | Sales | Presales | Sales readiness has critical gaps |
| Presales → Delivery | Presales | Delivery | Delivery readiness has critical gaps (Sales handover not accepted, technical discovery incomplete, scope/commercials/acceptance/delivery model unclear, high risks untreated) |

The Delivery stage captures agreed scope, commercial position, delivery approach, acceptance, service transition, roles and governance, risk treatment and dependency owners, and produces a Delivery Handover Pack.

Key files: `src/data/handoverLifecycle.js`, `src/utils/handoverLifecycle.js`, `src/data/deliveryHandoverModel.js`, `src/utils/delivery.js`, `src/components/HandoverGate.jsx`, `src/components/delivery/DeliveryWorkspace.jsx`.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run lint` — oxlint
- `npm test` — unit tests for readiness and handover logic (Node's built-in test runner)

Workspaces are stored in the browser's local storage; this is a prototype, not a system of record.
