// Structured, privacy-safe handover lifecycle definitions.
// Each gate moves through Draft → Submitted → Accepted, or back to Returned with
// structured reasons. No free text is captured, so a returned handover always
// points the sending team at a specific stage and section to strengthen.

export const HANDOVER_GATES = Object.freeze({
  SALES_TO_PRESALES: 'sales_to_presales',
  PRESALES_TO_DELIVERY: 'presales_to_delivery',
})

export const handoverStatusLabels = Object.freeze({
  draft: 'Draft',
  submitted: 'Submitted',
  accepted: 'Accepted',
  returned: 'Returned',
})

export const handoverGates = [
  {
    id: HANDOVER_GATES.SALES_TO_PRESALES,
    label: 'Sales → Presales',
    from: 'Sales',
    to: 'Presales',
    fromStage: 'qualify',
    toStage: 'presales',
  },
  {
    id: HANDOVER_GATES.PRESALES_TO_DELIVERY,
    label: 'Presales → Delivery',
    from: 'Presales',
    to: 'Delivery',
    fromStage: 'delivery',
    toStage: 'delivery',
  },
]

const reason = (id, label, stage, sectionId) => ({ id, label, stage, sectionId })

export const handoverReturnReasons = {
  [HANDOVER_GATES.SALES_TO_PRESALES]: [
    reason('business_context_unclear', 'Customer challenge or outcome is unclear', 'discover', 'situation'),
    reason('urgency_unclear', 'Why now or business impact is unclear', 'discover', 'why_now'),
    reason('capability_direction_unclear', 'Capability direction is unclear', 'shape', 'capabilities'),
    reason('qualification_incomplete', 'Qualification is too incomplete', 'qualify', 'business'),
    reason('scale_unclear', 'Opportunity scale is unclear', 'qualify', 'scale'),
    reason('timeline_unclear', 'Decision or delivery timeline is unclear', 'qualify', 'timescale'),
    reason('stakeholders_unclear', 'Stakeholder roles are unclear', 'qualify', 'stakeholders'),
    reason('commercial_unclear', 'Commercial readiness is unclear', 'qualify', 'commercial'),
    reason('no_presales_reason', 'No clear reason for Presales support', 'qualify', 'presales_readiness'),
  ],
  [HANDOVER_GATES.PRESALES_TO_DELIVERY]: [
    reason('scope_unclear', 'Agreed scope is unclear', 'delivery', 'scope'),
    reason('commercials_not_agreed', 'Commercial position is not agreed', 'delivery', 'commercial'),
    reason('technical_gaps_open', 'Technical discovery gaps remain open', 'presales', 'requirements'),
    reason('risks_untreated', 'Risks have no treatment', 'delivery', 'risks'),
    reason('dependencies_unowned', 'Dependencies have no owner', 'delivery', 'dependencies'),
    reason('acceptance_criteria_missing', 'Acceptance criteria are missing', 'delivery', 'acceptance'),
    reason('delivery_approach_unclear', 'Delivery approach or phasing is unclear', 'delivery', 'approach'),
    reason('service_transition_unclear', 'Service transition is unclear', 'delivery', 'service'),
    reason('roles_unclear', 'Delivery roles or governance are unclear', 'delivery', 'governance'),
  ],
}
