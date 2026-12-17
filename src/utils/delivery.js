import { HANDOVER_GATES, handoverStatusLabels } from '../data/handoverLifecycle.js'
import { deliverySections, dependencyOwnerOptions, riskTreatmentOptions } from '../data/deliveryHandoverModel.js'
import { dependencyOptions, technicalRiskOptions } from '../data/presalesDiscovery.js'
import { createSolutionShapingPack } from './solutionShaping.js'

export const deliveryReadinessLabels = Object.freeze({
  not_assessed: 'Not assessed',
  not_ready: 'Not ready for Delivery',
  ready_with_gaps: 'Ready with gaps',
  ready_for_delivery: 'Ready for Delivery',
})

const unresolvedValues = new Set(['unknown', 'partial', 'no', 'not_defined'])

function hasValue(value) {
  return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== ''
}

function labelFor(options, id) {
  return options.find((item) => item.id === id)?.label ?? id
}

function fieldFor(sectionId, fieldId) {
  return deliverySections.find((section) => section.id === sectionId)?.fields.find((field) => field.id === fieldId)
}

export function deliveryAnswerLabel(sectionId, fieldId, value) {
  const field = fieldFor(sectionId, fieldId)
  if (!field || !hasValue(value)) return null
  return (Array.isArray(value) ? value : [value]).map((item) => labelFor(field.options, item)).join(', ')
}

// Risks Presales rated high or unknown impact must have a Delivery treatment.
export function risksNeedingTreatment(state) {
  return Object.entries(state.technicalDiscovery?.risks ?? {})
    .filter(([, impact]) => ['high', 'medium', 'unknown'].includes(impact))
    .map(([id, impact]) => ({ id, impact, label: labelFor(technicalRiskOptions, id), treatment: state.delivery?.riskTreatments?.[id] ?? null }))
}

export function dependenciesNeedingOwner(state) {
  return (state.technicalDiscovery?.dependencies ?? [])
    .filter((id) => id !== 'none_identified')
    .map((id) => ({ id, label: labelFor(dependencyOptions, id), owner: state.delivery?.dependencyOwners?.[id] ?? null }))
}

function gap(id, area, importance, recommendedAction, owner, stage, sectionId, status = 'unanswered') {
  return { id, area, label: area, importance, recommendedAction, owner, stage, sectionId, status }
}

export function evaluateDeliveryReadiness(state, solutionReadiness) {
  const answers = state.delivery?.answers ?? {}
  const value = (sectionId, fieldId) => answers[sectionId]?.[fieldId]
  const gaps = []
  const strengths = []
  const add = (...args) => gaps.push(gap(...args))

  if (state.handovers?.[HANDOVER_GATES.SALES_TO_PRESALES]?.status !== 'accepted') add('delivery-sales-handover', 'Sales handover accepted by Presales', 'critical', 'Presales should accept the Sales handover before Delivery is engaged.', 'Presales', 'presales', 'context')
  else strengths.push('Presales has accepted the Sales handover.')

  if (['not_assessed', 'technical_discovery_needed'].includes(solutionReadiness?.status)) add('delivery-technical', 'Technical discovery', 'critical', 'Complete enough technical discovery to shape the solution.', 'Presales', 'presales', 'requirements')
  else strengths.push('Technical discovery supports solution shaping.')

  const critical = [
    ['scope', 'scope_agreed', 'Agreed scope', 'Agree the in-scope capabilities with the customer.', ['yes']],
    ['commercial', 'commercial_status', 'Commercial commitment', 'Reach at least a verbal commitment before handing to Delivery.', ['verbal_commitment', 'order_received', 'contract_signed']],
    ['acceptance', 'acceptance_criteria_agreed', 'Acceptance criteria', 'Agree how the customer will accept the solution.', ['yes']],
    ['approach', 'delivery_model', 'Delivery model', 'Confirm who leads delivery.', ['vodafone_led', 'partner_led', 'joint', 'customer_led']],
  ]
  const criticalFieldIds = new Set(critical.map(([, fieldId]) => fieldId))
  critical.forEach(([sectionId, fieldId, area, action, okValues]) => {
    const current = value(sectionId, fieldId)
    if (okValues.includes(current)) strengths.push(`${area} is established.`)
    else add(`delivery-${fieldId}`, area, current === 'partial' ? 'important' : 'critical', action, 'Presales', 'delivery', sectionId, hasValue(current) ? current : 'unanswered')
  })

  risksNeedingTreatment(state).forEach((risk) => {
    if (risk.treatment && risk.treatment !== 'open') return
    add(`delivery-risk-${risk.id}`, `Risk treatment: ${risk.label}`, risk.impact === 'high' ? 'critical' : 'important', 'Agree a mitigation, acceptance or transfer for this risk.', 'Shared', 'delivery', 'risks', risk.treatment ?? 'untreated')
  })

  dependenciesNeedingOwner(state).forEach((dependency) => {
    if (dependency.owner && dependency.owner !== 'unassigned') return
    add(`delivery-dependency-${dependency.id}`, `Dependency owner: ${dependency.label}`, 'important', 'Assign an owning party for this dependency.', 'Shared', 'delivery', 'dependencies', 'unassigned')
  })

  deliverySections.forEach((section) => section.fields.forEach((field) => {
    if (criticalFieldIds.has(field.id)) return
    const current = value(section.id, field.id)
    const values = Array.isArray(current) ? current : [current]
    if (!hasValue(current) || values.some((item) => unresolvedValues.has(item))) add(`delivery-${field.id}`, field.label.replace(/\?$/, ''), 'important', `Confirm: ${field.label.replace(/\?$/, '').toLowerCase()}.`, 'Presales', 'delivery', section.id, hasValue(current) ? values.join(', ') : 'unanswered')
  }))

  const started = Object.values(answers).some((section) => Object.values(section ?? {}).some(hasValue))
  const criticalCount = gaps.filter((item) => item.importance === 'critical').length
  const importantCount = gaps.filter((item) => item.importance === 'important').length
  let status = 'not_assessed'
  if (started) status = criticalCount ? 'not_ready' : importantCount ? 'ready_with_gaps' : 'ready_for_delivery'

  const summary = {
    not_assessed: 'Start the Delivery handover sections to assess readiness.',
    not_ready: 'Resolve the critical items before Delivery takes ownership.',
    ready_with_gaps: 'Delivery can take ownership, with the listed gaps carried into mobilisation.',
    ready_for_delivery: 'Scope, commercials, acceptance and ownership are clear enough for Delivery to mobilise.',
  }[status]

  return { status, label: deliveryReadinessLabels[status], summary, strengths, gaps, criticalCount, importantCount }
}

export function deliveryProgress(state) {
  const answers = state.delivery?.answers ?? {}
  const fields = deliverySections.flatMap((section) => section.fields.map((field) => hasValue(answers[section.id]?.[field.id])))
  const risks = risksNeedingTreatment(state).map((risk) => Boolean(risk.treatment))
  const dependencies = dependenciesNeedingOwner(state).map((dependency) => Boolean(dependency.owner))
  const accepted = state.handovers?.[HANDOVER_GATES.PRESALES_TO_DELIVERY]?.status === 'accepted'
  const items = [...fields, ...risks, ...dependencies, accepted]
  const addressed = items.filter(Boolean).length
  return { addressed, expected: items.length, percentage: Math.round((addressed / items.length) * 100) }
}

export function deliverySectionStatus(state, sectionId) {
  if (sectionId === 'context') return state.handovers?.[HANDOVER_GATES.SALES_TO_PRESALES]?.status === 'accepted' ? 'complete' : 'not_started'
  if (sectionId === 'handover') return state.handovers?.[HANDOVER_GATES.PRESALES_TO_DELIVERY]?.status === 'accepted' ? 'complete' : state.handovers?.[HANDOVER_GATES.PRESALES_TO_DELIVERY]?.status === 'draft' ? 'not_started' : 'partial'
  const items = sectionId === 'risks' ? risksNeedingTreatment(state).map((item) => item.treatment) : sectionId === 'dependencies' ? dependenciesNeedingOwner(state).map((item) => item.owner) : (deliverySections.find((section) => section.id === sectionId)?.fields ?? []).map((field) => state.delivery?.answers?.[sectionId]?.[field.id])
  if (!items.length) return 'complete'
  const answered = items.filter(hasValue).length
  return answered === items.length ? 'complete' : answered ? 'partial' : 'not_started'
}

function sectionLines(state, sectionId) {
  const section = deliverySections.find((item) => item.id === sectionId)
  return section.fields.map((field) => `${field.label.replace(/\?$/, '')}: ${deliveryAnswerLabel(sectionId, field.id, state.delivery?.answers?.[sectionId]?.[field.id]) ?? 'Not yet established'}`)
}

function handoverLine(label, handover) {
  if (!handover) return `${label}: Draft`
  const when = handover.decidedAt ?? handover.submittedAt
  return `${label}: ${handoverStatusLabels[handover.status]}${when ? ` (${when.slice(0, 10)})` : ''}${handover.returnCount ? `, returned ${handover.returnCount}×` : ''}`
}

export function createDeliveryHandoverPack(state, { qualificationSummary, presalesRecommendation, presalesSummary, deliveryReadiness, navigatorReference = null }) {
  const solution = createSolutionShapingPack(state, qualificationSummary, presalesRecommendation, presalesSummary, navigatorReference)
  const context = solution.opportunityContext
  return {
    navigatorReference,
    sections: [
      ['Opportunity Context', [`Sector: ${context.sector}`, `Primary situation: ${context.primarySituation}`, `Why now: ${context.whyNow.join(', ') || 'Not established'}`]],
      ['Business Outcomes', solution.businessOutcomes],
      ['Agreed Scope', [...context.capabilities.map((item) => `Capability: ${item}`), ...sectionLines(state, 'scope')]],
      ['Solution Areas', [...solution.solutionAreas.primary, ...solution.solutionAreas.supporting]],
      ['Commercial Position', sectionLines(state, 'commercial')],
      ['Delivery Approach', sectionLines(state, 'approach')],
      ['Key Requirements', [...solution.technicalRequirements, ...solution.nonFunctionalRequirements, ...solution.securityCompliance].slice(0, 15)],
      ['Migration / Change', solution.migrationChange],
      ['Acceptance & Success', sectionLines(state, 'acceptance')],
      ['Service Transition', [...sectionLines(state, 'service'), ...solution.serviceOperations]],
      ['Roles & Governance', sectionLines(state, 'governance')],
      ['Assumptions to Validate', solution.assumptions],
      ['Risks & Treatment', Object.entries(state.technicalDiscovery?.risks ?? {}).map(([id, impact]) => `${labelFor(technicalRiskOptions, id)}: ${impact} impact — ${state.delivery?.riskTreatments?.[id] ? labelFor(riskTreatmentOptions, state.delivery.riskTreatments[id]) : 'No treatment'}`)],
      ['Dependencies & Owners', dependenciesNeedingOwner(state).map((item) => `${item.label}: ${item.owner ? labelFor(dependencyOwnerOptions, item.owner) : 'Unassigned'}`)],
      ['Open Gaps Carried Into Delivery', deliveryReadiness.gaps.map((item) => `${item.area} — ${item.recommendedAction}`)],
      ['Handover History', [handoverLine('Sales → Presales', state.handovers?.[HANDOVER_GATES.SALES_TO_PRESALES]), handoverLine('Presales → Delivery', state.handovers?.[HANDOVER_GATES.PRESALES_TO_DELIVERY])]],
      ['Readiness', [`Delivery: ${deliveryReadiness.label}`, `Design: ${solution.readiness}`]],
    ],
  }
}

export function formatDeliveryHandoverPack(pack) {
  return [
    'Presales to Delivery Handover Pack',
    ...(pack.navigatorReference ? ['', 'Navigator Reference:', pack.navigatorReference] : []),
    '',
    ...pack.sections.flatMap(([title, items], index) => [`${index + 1}. ${title}`, ...(items.length ? items : ['Not yet established']).map((item) => `- ${item}`), '']),
    'Privacy: structured, anonymous business and technical context only.',
  ].join('\n')
}
