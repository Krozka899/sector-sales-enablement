import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEmptyJourneyState, normaliseJourneyState } from '../src/data/journeyState.js'
import { evaluateSalesReadiness } from '../src/utils/readiness.js'
import { evaluateSubmitEligibility } from '../src/utils/handoverLifecycle.js'
import { createJourneyProgress, journeyStageOrder } from '../src/utils/journeyProgress.js'
import { salesReadyState } from './fixtures.js'

test('an empty journey is not assessed and cannot be submitted', () => {
  const readiness = evaluateSalesReadiness(createEmptyJourneyState())
  assert.equal(readiness.status, 'not_assessed')
  assert.equal(evaluateSubmitEligibility(readiness).eligible, false)
})

test('missing core context blocks the Sales to Presales handover', () => {
  const state = { ...salesReadyState(), primarySituationId: null }
  const readiness = evaluateSalesReadiness(state)
  assert.equal(readiness.status, 'more_discovery_needed')
  assert.ok(readiness.gaps.some((gap) => gap.id === 'sales-challenge' && gap.importance === 'critical'))
  assert.equal(evaluateSubmitEligibility(readiness).eligible, false)
})

test('complete core context is submittable with qualification gaps carried', () => {
  const readiness = evaluateSalesReadiness(salesReadyState())
  assert.equal(readiness.criticalCount, 0)
  assert.equal(readiness.status, 'ready_with_gaps')
  assert.equal(evaluateSubmitEligibility(readiness).eligible, true)
})

test('the journey now includes a Delivery stage', () => {
  assert.equal(journeyStageOrder.at(-1), 'delivery')
  const progress = createJourneyProgress(salesReadyState())
  assert.equal(progress.stages.length, 7)
  assert.equal(progress.stages.at(-1).id, 'delivery')
  assert.equal(progress.stages.at(-1).percentage, 0)
})

test('older saved workspaces gain empty handovers and delivery state', () => {
  const legacy = { ...salesReadyState(), handovers: undefined, delivery: undefined, handoverStatus: 'viewed' }
  const state = normaliseJourneyState(legacy)
  assert.equal(state.handovers.sales_to_presales.status, 'draft')
  assert.deepEqual(state.delivery.answers, {})
})
