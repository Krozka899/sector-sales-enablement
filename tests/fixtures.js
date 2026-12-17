import { createEmptyJourneyState } from '../src/data/journeyState.js'
import { transitionHandover } from '../src/utils/handoverLifecycle.js'

export function salesReadyState() {
  const state = createEmptyJourneyState()
  return {
    ...state,
    sectorId: 'public_sector',
    primarySituationId: 'costs_are_increasing',
    whyNowIds: ['contract_renewal'],
    businessImpactIds: ['revenue_risk'],
    businessOutcomeIds: ['grow_revenue'],
    primaryOutcomeId: 'grow_revenue',
    transformationThemeIds: ['cloud_ai_transformation'],
    selectedCapabilityIds: ['connectivity'],
    conversationStageId: 'early-discovery',
  }
}

export function withAcceptedSalesHandover(state) {
  let handover = state.handovers.sales_to_presales
  handover = transitionHandover(handover, 'submit', { at: '2026-01-01T09:00:00.000Z' })
  handover = transitionHandover(handover, 'accept', { at: '2026-01-02T09:00:00.000Z' })
  return { ...state, handovers: { ...state.handovers, sales_to_presales: handover } }
}

export function deliveryReadyState() {
  const state = withAcceptedSalesHandover(salesReadyState())
  return {
    ...state,
    technicalDiscovery: { ...state.technicalDiscovery, risks: { migration_complexity: 'high', skills_gap: 'low' }, dependencies: ['network'] },
    delivery: {
      answers: {
        scope: { scope_agreed: 'yes', out_of_scope_agreed: 'yes', design_maturity: 'validated' },
        commercial: { commercial_status: 'contract_signed', order_type: 'new_service', pricing_assumptions_documented: 'yes' },
        approach: { delivery_model: 'vodafone_led', phasing: 'phased', target_start: 'under_3_months' },
        acceptance: { acceptance_criteria_agreed: 'yes', success_measures_linked: 'yes', acceptance_method: 'testing_signoff' },
        service: { service_model: 'managed_service', service_owner_identified: 'yes', early_life_support_agreed: 'yes' },
        governance: { roles_identified: ['project_manager', 'technical_lead'], customer_governance_agreed: 'yes', escalation_route_defined: 'yes' },
      },
      riskTreatments: { migration_complexity: 'mitigation_planned' },
      dependencyOwners: { network: 'vodafone' },
    },
  }
}

export const solutionReady = { status: 'ready_for_solution_shaping', gaps: [] }
