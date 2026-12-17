import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createQualificationSummary } from '../src/utils/qualification.js'
import { createPresalesRecommendation } from '../src/utils/recommendationRules.js'
import { createPresalesWorkspaceSummary } from '../src/utils/presalesDiscovery.js'
import { createDeliveryHandoverPack, deliveryProgress, evaluateDeliveryReadiness, formatDeliveryHandoverPack } from '../src/utils/delivery.js'
import { deliveryReadyState, salesReadyState, solutionReady } from './fixtures.js'

test('delivery is not assessed until delivery answers start', () => {
  assert.equal(evaluateDeliveryReadiness(salesReadyState(), solutionReady).status, 'not_assessed')
})

test('a fully confirmed delivery handover is ready', () => {
  const readiness = evaluateDeliveryReadiness(deliveryReadyState(), solutionReady)
  assert.deepEqual(readiness.gaps, [])
  assert.equal(readiness.status, 'ready_for_delivery')
})

test('Sales handover must be accepted before Delivery', () => {
  const state = deliveryReadyState()
  state.handovers = { ...state.handovers, sales_to_presales: { ...state.handovers.sales_to_presales, status: 'submitted' } }
  const readiness = evaluateDeliveryReadiness(state, solutionReady)
  assert.equal(readiness.status, 'not_ready')
  assert.ok(readiness.gaps.some((gap) => gap.id === 'delivery-sales-handover' && gap.importance === 'critical'))
})

test('incomplete technical discovery blocks Delivery', () => {
  const readiness = evaluateDeliveryReadiness(deliveryReadyState(), { status: 'technical_discovery_needed' })
  assert.ok(readiness.gaps.some((gap) => gap.id === 'delivery-technical'))
})

test('untreated high risks are critical and unowned dependencies are important', () => {
  const state = deliveryReadyState()
  state.delivery = { ...state.delivery, riskTreatments: { migration_complexity: 'open' }, dependencyOwners: {} }
  const readiness = evaluateDeliveryReadiness(state, solutionReady)
  assert.equal(readiness.gaps.find((gap) => gap.id === 'delivery-risk-migration_complexity')?.importance, 'critical')
  assert.equal(readiness.gaps.find((gap) => gap.id === 'delivery-dependency-network')?.importance, 'important')
  assert.equal(readiness.gaps.some((gap) => gap.id === 'delivery-risk-skills_gap'), false, 'low-impact risks need no treatment')
})

test('a proposal-only commercial position is critical; partial scope is important', () => {
  const state = deliveryReadyState()
  state.delivery.answers = { ...state.delivery.answers, commercial: { ...state.delivery.answers.commercial, commercial_status: 'proposal_submitted' }, scope: { ...state.delivery.answers.scope, scope_agreed: 'partial' } }
  const readiness = evaluateDeliveryReadiness(state, solutionReady)
  assert.equal(readiness.gaps.find((gap) => gap.id === 'delivery-commercial_status')?.importance, 'critical')
  assert.equal(readiness.gaps.find((gap) => gap.id === 'delivery-scope_agreed')?.importance, 'important')
})

test('delivery progress counts answers, treatments, owners and acceptance', () => {
  const progress = deliveryProgress(deliveryReadyState())
  assert.equal(progress.expected, progress.addressed + 1, 'only acceptance is outstanding')
})

test('the Delivery Handover Pack is structured and anonymous', () => {
  const state = deliveryReadyState()
  const qualificationSummary = createQualificationSummary(state.qualification)
  const presalesRecommendation = createPresalesRecommendation(state, qualificationSummary)
  const presalesSummary = createPresalesWorkspaceSummary(state, qualificationSummary)
  const deliveryReadiness = evaluateDeliveryReadiness(state, solutionReady)
  const pack = createDeliveryHandoverPack(state, { qualificationSummary, presalesRecommendation, presalesSummary, deliveryReadiness, navigatorReference: 'NAV-2026-0001' })
  const titles = pack.sections.map(([title]) => title)
  for (const title of ['Agreed Scope', 'Commercial Position', 'Risks & Treatment', 'Dependencies & Owners', 'Handover History']) assert.ok(titles.includes(title), title)
  const text = formatDeliveryHandoverPack(pack)
  assert.match(text, /Presales to Delivery Handover Pack/)
  assert.match(text, /NAV-2026-0001/)
  assert.match(text, /Migration complexity: high impact — Mitigation planned/)
  assert.match(text, /Network: Vodafone/)
  assert.match(text, /Sales → Presales: Accepted \(2026-01-02\)/)
})
