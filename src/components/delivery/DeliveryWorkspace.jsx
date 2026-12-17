import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleDashed, Copy, Download, FileOutput, Lock } from 'lucide-react'
import { useJourney } from '../../context/useJourney'
import { usePresalesSummary } from '../../context/usePresalesSummary'
import { useReadiness } from '../../context/useReadiness'
import { useOpportunityWorkspaces } from '../../context/useOpportunityWorkspaces'
import { HANDOVER_GATES } from '../../data/handoverLifecycle'
import { deliverySections, deliveryWorkspaceViews, dependencyOwnerOptions, riskTreatmentOptions } from '../../data/deliveryHandoverModel'
import { createDeliveryHandoverPack, dependenciesNeedingOwner, formatDeliveryHandoverPack, risksNeedingTreatment } from '../../utils/delivery'
import { createSolutionShapingPack } from '../../utils/solutionShaping'
import { downloadTextFile } from '../../utils/localFiles'
import { trackEvent } from '../../utils/analytics'
import { ANALYTICS_EVENTS } from '../../utils/analyticsEvents'
import HandoverGate from '../HandoverGate'
import { DiscoveryField } from '../presales/DiscoveryControls'

function ChoiceRow({ legend, options, value, onSelect }) {
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-3">
      <legend className="px-1 text-xs font-bold text-slate-800">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onSelect(option.id)} className={`min-h-8 rounded-lg border px-2.5 py-1 text-[11px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000] ${value === option.id ? 'border-[#e60000] bg-red-50 text-slate-900' : 'border-slate-300 text-slate-600'}`}>{option.label}</button>)}</div>
    </fieldset>
  )
}

function ReadinessPanel({ readiness }) {
  const tone = readiness.status === 'ready_for_delivery' ? 'border-emerald-200 bg-emerald-50' : readiness.status === 'ready_with_gaps' ? 'border-blue-200 bg-blue-50' : 'border-amber-200 bg-amber-50'
  return (
    <div className={`mb-4 rounded-xl border p-3 ${tone}`}>
      <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">Delivery readiness</p>
      <p className="mt-1 text-sm font-bold text-slate-900">{readiness.label}{readiness.criticalCount ? ` · ${readiness.criticalCount} critical` : ''}{readiness.importantCount ? ` · ${readiness.importantCount} to confirm` : ''}</p>
      <p className="mt-1 text-xs leading-5 text-slate-600">{readiness.summary}</p>
    </div>
  )
}

function DeliveryPack({ readiness }) {
  const { state, qualificationSummary, presalesRecommendation } = useJourney()
  const presalesSummary = usePresalesSummary()
  const { activeWorkspace } = useOpportunityWorkspaces()
  const [pack, setPack] = useState(null)
  const [status, setStatus] = useState('')
  const reference = activeWorkspace?.navigatorReference ?? null

  const generate = () => {
    setPack(createDeliveryHandoverPack(state, { qualificationSummary, presalesRecommendation, presalesSummary, deliveryReadiness: readiness, navigatorReference: reference }))
    setStatus('')
    trackEvent(ANALYTICS_EVENTS.DELIVERY_PACK_GENERATED, { readiness_status: readiness.status })
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatDeliveryHandoverPack(pack))
      setStatus('copied')
      trackEvent(ANALYTICS_EVENTS.DELIVERY_PACK_COPIED, { readiness_status: readiness.status })
    } catch {
      setStatus('error')
    }
  }
  const download = () => {
    downloadTextFile(`${(reference ?? 'opportunity').toLowerCase()}-delivery-handover.txt`, formatDeliveryHandoverPack(pack))
    setStatus('downloaded')
    trackEvent(ANALYTICS_EVENTS.DELIVERY_PACK_EXPORTED, { readiness_status: readiness.status })
  }

  if (!pack) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <FileOutput className="mx-auto text-slate-400" size={28} aria-hidden="true" />
        <h4 className="mt-3 text-base font-bold text-slate-900">Delivery Handover Pack</h4>
        <p className="mx-auto mt-1 max-w-2xl text-sm leading-6 text-slate-600">Assemble scope, commercial position, delivery approach, acceptance, service transition, risk treatment, dependency owners and open gaps into one anonymous pack for the Delivery team.</p>
        <button type="button" onClick={generate} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e60000] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#bd0000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000]"><FileOutput size={16} aria-hidden="true" /> Generate pack</button>
      </div>
    )
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-5 py-4 text-white">
        <div><p className="text-[10px] font-bold tracking-wider text-red-300 uppercase">Structured output</p><h4 className="mt-1 text-lg font-bold">Presales → Delivery Handover Pack</h4></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={generate} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/20 focus-visible:outline-2 focus-visible:outline-white">Refresh</button>
          <button type="button" onClick={download} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/20 focus-visible:outline-2 focus-visible:outline-white"><Download size={15} aria-hidden="true" />Download</button>
          <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-white">{status === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}{status === 'copied' ? 'Pack copied' : status === 'error' ? 'Try copy again' : 'Copy pack'}</button>
        </div>
      </div>
      <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
        {pack.sections.map(([title, items], index) => (
          <section key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <h5 className="text-xs font-bold text-slate-900">{index + 1}. {title}</h5>
            {items.length ? <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-700">{items.map((item) => <li key={item}>• {item}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">Not yet established</p>}
          </section>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{status === 'copied' ? 'Delivery Handover Pack copied' : status === 'downloaded' ? 'Delivery Handover Pack downloaded' : status === 'error' ? 'Delivery Handover Pack could not be copied' : ''}</p>
    </article>
  )
}

function DeliveryWorkspace({ activeSectionId = 'context', onSectionChange, onNavigate, onBack }) {
  const { state, qualificationSummary, presalesRecommendation, setDeliveryValue, toggleDeliveryValue, setRiskTreatment, setDependencyOwner } = useJourney()
  const presalesSummary = usePresalesSummary()
  const { delivery: readiness } = useReadiness()
  const activeIndex = Math.max(0, deliveryWorkspaceViews.findIndex((view) => view.id === activeSectionId))
  const activeView = deliveryWorkspaceViews[activeIndex].id
  const section = deliverySections.find((item) => item.id === activeView)
  const salesAccepted = state.handovers[HANDOVER_GATES.SALES_TO_PRESALES].status === 'accepted'

  if (!state.sectorId) {
    return <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center"><CircleDashed className="mx-auto text-slate-400" size={28} aria-hidden="true" /><h3 className="mt-3 text-base font-bold text-slate-900">Build Sales and Presales context first</h3></div>
  }

  const solution = createSolutionShapingPack(state, qualificationSummary, presalesRecommendation, presalesSummary)
  const risks = risksNeedingTreatment(state)
  const dependencies = dependenciesNeedingOwner(state)

  return (
    <div>
      <ReadinessPanel readiness={readiness} />
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        {activeView === 'context' && (
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#d90000] uppercase">Context received from Presales</p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">What Delivery inherits</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Delivery builds on the accepted Sales handover and the Presales solution shaping. Confirm scope, commercials and ownership here rather than re-running discovery.</p>
            {!salesAccepted && <p className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"><Lock size={14} aria-hidden="true" /> Presales has not yet accepted the Sales handover. Delivery can prepare, but the Delivery handover cannot be submitted until it is accepted.</p>}
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Sector', solution.opportunityContext.sector],
                ['Primary situation', solution.opportunityContext.primarySituation],
                ['Business outcomes', solution.businessOutcomes.join(', ')],
                ['Capabilities', solution.opportunityContext.capabilities.join(', ')],
                ['Solution areas', [...solution.solutionAreas.primary, ...solution.solutionAreas.supporting].join(', ')],
                ['Design readiness', solution.readiness],
                ['Assumptions', solution.assumptions.join('; ')],
                ['Risks from Presales', solution.risks.join('; ')],
                ['Dependencies', solution.dependencies.join(', ')],
              ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><dt className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">{label}</dt><dd className={`mt-1 text-xs leading-5 font-semibold ${value ? 'text-slate-700' : 'text-slate-400'}`}>{value || 'Not yet established'}</dd></div>)}
            </dl>
          </div>
        )}

        {section && (
          <section aria-labelledby={`delivery-${section.id}`}>
            <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">Delivery handover</p>
            <h3 id={`delivery-${section.id}`} className="mt-1 text-base font-bold text-slate-900">{section.label}</h3>
            <p className="mt-1 text-xs text-slate-500">{section.description}</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">{section.fields.map((field) => <DiscoveryField key={field.id} field={field} value={state.delivery.answers[section.id]?.[field.id]} onSet={(fieldId, value) => setDeliveryValue(section.id, fieldId, value)} onToggle={(fieldId, value) => toggleDeliveryValue(section.id, fieldId, value)} guidanceId={`delivery.${section.id}.${field.id}`} />)}</div>
          </section>
        )}

        {activeView === 'risks' && (
          <section aria-labelledby="delivery-risks-title">
            <h3 id="delivery-risks-title" className="text-base font-bold text-slate-900">Risk treatment</h3>
            <p className="mt-1 text-sm text-slate-600">Every medium, high or unknown-impact risk from Presales needs a treatment before Delivery takes ownership.</p>
            {risks.length ? <div className="mt-3 grid gap-2 lg:grid-cols-2">{risks.map((risk) => <ChoiceRow key={risk.id} legend={`${risk.label} (${risk.impact} impact)`} options={riskTreatmentOptions} value={risk.treatment} onSelect={(value) => setRiskTreatment(risk.id, value)} />)}</div> : <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No medium, high or unknown-impact risks were recorded by Presales. <button type="button" onClick={() => onNavigate('presales', 'risks')} className="font-bold text-[#d90000] hover:underline">Review Presales risks</button></p>}
          </section>
        )}

        {activeView === 'dependencies' && (
          <section aria-labelledby="delivery-dependencies-title">
            <h3 id="delivery-dependencies-title" className="text-base font-bold text-slate-900">Dependency owners</h3>
            <p className="mt-1 text-sm text-slate-600">Assign the owning party for each dependency Presales identified.</p>
            {dependencies.length ? <div className="mt-3 grid gap-2 lg:grid-cols-2">{dependencies.map((dependency) => <ChoiceRow key={dependency.id} legend={dependency.label} options={dependencyOwnerOptions} value={dependency.owner} onSelect={(value) => setDependencyOwner(dependency.id, value)} />)}</div> : <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No dependencies were recorded by Presales. <button type="button" onClick={() => onNavigate('presales', 'dependencies')} className="font-bold text-[#d90000] hover:underline">Review Presales dependencies</button></p>}
          </section>
        )}

        {activeView === 'handover' && (
          <div className="space-y-4">
            <HandoverGate gate={HANDOVER_GATES.PRESALES_TO_DELIVERY} readiness={readiness} onNavigate={onNavigate} />
            <DeliveryPack readiness={readiness} />
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <button type="button" onClick={() => activeIndex === 0 ? onBack() : onSectionChange(deliveryWorkspaceViews[activeIndex - 1].id)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000]"><ArrowLeft size={16} aria-hidden="true" /> {activeIndex === 0 ? 'Back to Presales' : 'Back'}</button>
        {activeIndex < deliveryWorkspaceViews.length - 1 && <button type="button" onClick={() => onSectionChange(deliveryWorkspaceViews[activeIndex + 1].id)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000]">Continue <ArrowRight size={16} aria-hidden="true" /></button>}
      </div>
    </div>
  )
}

export default DeliveryWorkspace
