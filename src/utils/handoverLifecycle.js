import { HANDOVER_GATES, handoverReturnReasons } from '../data/handoverLifecycle.js'

export function createEmptyHandover() {
  return { status: 'draft', submittedAt: null, decidedAt: null, returnReasonIds: [], submitCount: 0, returnCount: 0, history: [] }
}

export function createEmptyHandovers() {
  return Object.fromEntries(Object.values(HANDOVER_GATES).map((gate) => [gate, createEmptyHandover()]))
}

export function normaliseHandovers(saved) {
  const empty = createEmptyHandovers()
  if (!saved || typeof saved !== 'object') return empty
  return Object.fromEntries(Object.keys(empty).map((gate) => {
    const value = saved[gate]
    if (!value || typeof value !== 'object' || !['draft', 'submitted', 'accepted', 'returned'].includes(value.status)) return [gate, empty[gate]]
    return [gate, { ...empty[gate], ...value, returnReasonIds: Array.isArray(value.returnReasonIds) ? value.returnReasonIds : [], history: Array.isArray(value.history) ? value.history : [] }]
  }))
}

// Allowed transitions. Anything else leaves the handover unchanged.
const transitions = {
  submit: ['draft', 'returned'],
  accept: ['submitted'],
  return: ['submitted'],
  reopen: ['accepted', 'submitted'],
}

export function canTransition(handover, action) {
  return Boolean(transitions[action]?.includes(handover?.status))
}

export function transitionHandover(handover, action, { at = new Date().toISOString(), reasonIds = [], gate = null } = {}) {
  if (!canTransition(handover, action)) return handover
  const validReasonIds = gate ? reasonIds.filter((id) => handoverReturnReasons[gate]?.some((item) => item.id === id)) : reasonIds
  if (action === 'return' && !validReasonIds.length) return handover
  const entry = { action, at, ...(action === 'return' ? { reasonIds: validReasonIds } : {}) }
  const history = [...handover.history, entry].slice(-20)
  switch (action) {
    case 'submit':
      return { ...handover, status: 'submitted', submittedAt: at, decidedAt: null, submitCount: handover.submitCount + 1, history }
    case 'accept':
      return { ...handover, status: 'accepted', decidedAt: at, returnReasonIds: [], history }
    case 'return':
      return { ...handover, status: 'returned', decidedAt: at, returnReasonIds: validReasonIds, returnCount: handover.returnCount + 1, history }
    case 'reopen':
      return { ...handover, status: 'draft', submittedAt: null, decidedAt: null, history }
    default:
      return handover
  }
}

// A handover can be submitted once readiness has no critical gaps.
export function evaluateSubmitEligibility(readiness) {
  const criticalGaps = (readiness?.gaps ?? []).filter((item) => item.importance === 'critical')
  return { eligible: criticalGaps.length === 0 && readiness?.status !== 'not_assessed', criticalGaps }
}

export function returnReasonsFor(gate, ids = []) {
  return (handoverReturnReasons[gate] ?? []).filter((item) => ids.includes(item.id))
}

export function handoverCycleMetrics(handover) {
  const firstSubmit = handover.history.find((item) => item.action === 'submit')
  const lastAccept = [...handover.history].reverse().find((item) => item.action === 'accept')
  const hoursToAccept = firstSubmit && lastAccept ? Math.max(0, Math.round((new Date(lastAccept.at) - new Date(firstSubmit.at)) / 36e5)) : null
  return { submitCount: handover.submitCount, returnCount: handover.returnCount, acceptedFirstTime: handover.status === 'accepted' && handover.returnCount === 0, hoursToAccept }
}
