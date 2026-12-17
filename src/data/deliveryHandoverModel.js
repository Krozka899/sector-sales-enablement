// Structured Presales → Delivery handover model. Every answer is a predefined
// option so the Delivery Handover Pack stays anonymous and comparable.

const opts = (pairs) => pairs.map(([id, label]) => ({ id, label }))
const status = (id, label) => ({ id, label, type: 'single', options: opts([['yes', 'Yes'], ['partial', 'Partial'], ['no', 'No'], ['unknown', 'Unknown']]) })
const single = (id, label, pairs) => ({ id, label, type: 'single', options: opts(pairs) })
const multi = (id, label, pairs) => ({ id, label, type: 'multi', options: opts(pairs) })

export const deliverySections = [
  {
    id: 'scope', label: 'Agreed Scope', description: 'Confirm what is being delivered and what is explicitly out of scope.',
    fields: [
      status('scope_agreed', 'In-scope capabilities agreed with the customer?'),
      status('out_of_scope_agreed', 'Out-of-scope items agreed?'),
      single('design_maturity', 'Solution design maturity', [['high_level', 'High-level only'], ['detailed', 'Detailed design'], ['validated', 'Validated with customer'], ['unknown', 'Unknown']]),
    ],
  },
  {
    id: 'commercial', label: 'Commercial Position', description: 'Record the commercial stage reached, without values or contract identifiers.',
    fields: [
      single('commercial_status', 'Commercial status', [['proposal_submitted', 'Proposal submitted'], ['verbal_commitment', 'Verbal commitment'], ['order_received', 'Order received'], ['contract_signed', 'Contract signed'], ['unknown', 'Unknown']]),
      single('order_type', 'Order type', [['new_service', 'New service'], ['change_to_existing', 'Change to existing'], ['renewal_with_change', 'Renewal with change'], ['unknown', 'Unknown']]),
      status('pricing_assumptions_documented', 'Pricing assumptions documented?'),
    ],
  },
  {
    id: 'approach', label: 'Delivery Approach', description: 'Set out how and when delivery is expected to happen.',
    fields: [
      single('delivery_model', 'Delivery model', [['vodafone_led', 'Vodafone-led'], ['partner_led', 'Partner-led'], ['joint', 'Joint delivery'], ['customer_led', 'Customer-led'], ['unknown', 'Unknown']]),
      single('phasing', 'Phasing', [['single_phase', 'Single phase'], ['phased', 'Phased'], ['pilot_then_rollout', 'Pilot then rollout'], ['unknown', 'Unknown']]),
      single('target_start', 'Target start', [['immediate', 'Immediate'], ['under_3_months', 'Under 3 months'], ['3_to_6_months', '3–6 months'], ['over_6_months', 'Over 6 months'], ['unknown', 'Unknown']]),
    ],
  },
  {
    id: 'acceptance', label: 'Acceptance & Success', description: 'Agree how the customer will accept the solution and measure success.',
    fields: [
      status('acceptance_criteria_agreed', 'Acceptance criteria agreed?'),
      status('success_measures_linked', 'Success measures linked to business outcomes?'),
      single('acceptance_method', 'Acceptance method', [['testing_signoff', 'Testing sign-off'], ['service_acceptance', 'Service acceptance'], ['milestone_based', 'Milestone-based'], ['not_defined', 'Not defined'], ['unknown', 'Unknown']]),
    ],
  },
  {
    id: 'service', label: 'Service Transition', description: 'Confirm how the solution moves into live service.',
    fields: [
      single('service_model', 'Target service model', [['managed_service', 'Managed service'], ['co_managed', 'Co-managed'], ['customer_operated', 'Customer operated'], ['unknown', 'Unknown']]),
      status('service_owner_identified', 'Service owner role identified?'),
      status('early_life_support_agreed', 'Early-life support agreed?'),
    ],
  },
  {
    id: 'governance', label: 'Roles & Governance', description: 'Identify delivery roles and governance without naming people.',
    fields: [
      multi('roles_identified', 'Delivery roles identified', [['project_manager', 'Project manager'], ['solution_architect', 'Solution architect'], ['technical_lead', 'Technical lead'], ['service_manager', 'Service manager'], ['commercial_manager', 'Commercial manager'], ['customer_sponsor', 'Customer sponsor role'], ['unknown', 'Unknown']]),
      status('customer_governance_agreed', 'Joint governance cadence agreed?'),
      status('escalation_route_defined', 'Escalation route defined?'),
    ],
  },
]

export const riskTreatmentOptions = opts([['mitigation_planned', 'Mitigation planned'], ['accepted', 'Accepted'], ['transferred', 'Transferred'], ['open', 'Open']])

export const dependencyOwnerOptions = opts([['vodafone', 'Vodafone'], ['customer', 'Customer'], ['third_party', 'Third party'], ['unassigned', 'Unassigned']])

export const deliveryWorkspaceViews = [
  { id: 'context', label: 'Context from Presales' },
  ...deliverySections.map(({ id, label }) => ({ id, label })),
  { id: 'risks', label: 'Risk Treatment' },
  { id: 'dependencies', label: 'Dependency Owners' },
  { id: 'handover', label: 'Delivery Handover' },
]

export function createEmptyDeliveryState() {
  return { answers: {}, riskTreatments: {}, dependencyOwners: {} }
}

export function normaliseDeliveryState(saved) {
  const empty = createEmptyDeliveryState()
  if (!saved || typeof saved !== 'object') return empty
  return {
    answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
    riskTreatments: saved.riskTreatments && typeof saved.riskTreatments === 'object' ? saved.riskTreatments : {},
    dependencyOwners: saved.dependencyOwners && typeof saved.dependencyOwners === 'object' ? saved.dependencyOwners : {},
  }
}
