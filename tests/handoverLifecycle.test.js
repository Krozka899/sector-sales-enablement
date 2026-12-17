import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canTransition, createEmptyHandover, evaluateSubmitEligibility, handoverCycleMetrics, normaliseHandovers, transitionHandover } from '../src/utils/handoverLifecycle.js'

const at = (hour) => `2026-01-01T${String(hour).padStart(2, '0')}:00:00.000Z`

test('a new handover starts as a draft', () => {
  const handover = createEmptyHandover()
  assert.equal(handover.status, 'draft')
  assert.equal(handover.submitCount, 0)
})

test('submit, return and resubmit records reasons and counts', () => {
  let handover = transitionHandover(createEmptyHandover(), 'submit', { at: at(9) })
  assert.equal(handover.status, 'submitted')
  handover = transitionHandover(handover, 'return', { at: at(10), reasonIds: ['scale_unclear', 'not_a_reason'], gate: 'sales_to_presales' })
  assert.equal(handover.status, 'returned')
  assert.deepEqual(handover.returnReasonIds, ['scale_unclear'])
  handover = transitionHandover(handover, 'submit', { at: at(11) })
  handover = transitionHandover(handover, 'accept', { at: at(13) })
  assert.equal(handover.status, 'accepted')
  assert.deepEqual(handover.returnReasonIds, [])
  assert.deepEqual(handoverCycleMetrics(handover), { submitCount: 2, returnCount: 1, acceptedFirstTime: false, hoursToAccept: 4 })
})

test('a return without a valid reason is ignored', () => {
  const submitted = transitionHandover(createEmptyHandover(), 'submit', { at: at(9) })
  assert.equal(transitionHandover(submitted, 'return', { reasonIds: [] }), submitted)
  assert.equal(transitionHandover(submitted, 'return', { reasonIds: ['made_up'], gate: 'sales_to_presales' }), submitted)
})

test('invalid transitions leave the handover unchanged', () => {
  const draft = createEmptyHandover()
  assert.equal(canTransition(draft, 'accept'), false)
  assert.equal(transitionHandover(draft, 'accept'), draft)
  assert.equal(transitionHandover(draft, 'return', { reasonIds: ['scale_unclear'] }), draft)
})

test('an accepted handover can be reopened to draft', () => {
  let handover = transitionHandover(createEmptyHandover(), 'submit', { at: at(9) })
  handover = transitionHandover(handover, 'accept', { at: at(10) })
  handover = transitionHandover(handover, 'reopen', { at: at(11) })
  assert.equal(handover.status, 'draft')
  assert.equal(handover.history.length, 3)
})

test('submit is blocked while critical gaps remain', () => {
  assert.equal(evaluateSubmitEligibility({ status: 'more_discovery_needed', gaps: [{ importance: 'critical' }] }).eligible, false)
  assert.equal(evaluateSubmitEligibility({ status: 'not_assessed', gaps: [] }).eligible, false)
  assert.equal(evaluateSubmitEligibility({ status: 'ready_with_gaps', gaps: [{ importance: 'important' }] }).eligible, true)
})

test('saved handovers are normalised safely', () => {
  const handovers = normaliseHandovers({ sales_to_presales: { status: 'accepted', history: 'bad' }, presales_to_delivery: { status: 'weird' } })
  assert.equal(handovers.sales_to_presales.status, 'accepted')
  assert.deepEqual(handovers.sales_to_presales.history, [])
  assert.equal(handovers.presales_to_delivery.status, 'draft')
  assert.equal(normaliseHandovers(null).sales_to_presales.status, 'draft')
})
