import { useState } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock3, CornerUpLeft, RotateCcw, Send } from 'lucide-react'
import { useJourney } from '../context/useJourney'
import { handoverGates, handoverReturnReasons, handoverStatusLabels } from '../data/handoverLifecycle'
import { evaluateSubmitEligibility, returnReasonsFor } from '../utils/handoverLifecycle'
import { trackEvent } from '../utils/analytics'
import { ANALYTICS_EVENTS } from '../utils/analyticsEvents'

const statusStyles = {
  draft: 'bg-slate-100 text-slate-600',
  submitted: 'bg-blue-50 text-blue-700',
  accepted: 'bg-emerald-50 text-emerald-700',
  returned: 'bg-amber-50 text-amber-800',
}

export function HandoverStatusChip({ status }) {
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyles[status] ?? statusStyles.draft}`}>{handoverStatusLabels[status] ?? status}</span>
}

function formatWhen(value) {
  if (!value) return ''
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const linkClass = 'inline-flex items-center gap-1 text-xs font-bold text-[#d90000] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000]'
const primaryClass = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e60000] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#bd0000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000] disabled:cursor-not-allowed disabled:opacity-45'
const secondaryClass = 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000] disabled:cursor-not-allowed disabled:opacity-45'

function HandoverGate({ gate, readiness, onNavigate }) {
  const { state, transitionHandover } = useJourney()
  const definition = handoverGates.find((item) => item.id === gate)
  const handover = state.handovers[gate]
  const [returning, setReturning] = useState(false)
  const [reasonIds, setReasonIds] = useState([])
  const { eligible, criticalGaps } = evaluateSubmitEligibility(readiness)
  const returnedReasons = returnReasonsFor(gate, handover.returnReasonIds)

  const act = (action, reasons = []) => {
    transitionHandover(gate, action, reasons)
    if (action === 'submit') trackEvent(ANALYTICS_EVENTS.HANDOVER_SUBMITTED, { gate, readiness_status: readiness.status, resubmission: handover.status === 'returned' })
    if (action === 'accept') trackEvent(ANALYTICS_EVENTS.HANDOVER_ACCEPTED, { gate, return_count: handover.returnCount })
    if (action === 'return') reasons.forEach((reason) => trackEvent(ANALYTICS_EVENTS.HANDOVER_RETURNED, { gate, reason }))
    if (action === 'reopen') trackEvent(ANALYTICS_EVENTS.HANDOVER_REOPENED, { gate })
    setReturning(false)
    setReasonIds([])
  }

  const toggleReason = (id) => setReasonIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby={`handover-${gate}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-wider text-[#d90000] uppercase">Handover gate</p>
          <h4 id={`handover-${gate}-title`} className="mt-1 text-base font-bold text-slate-900">{definition.label} handover</h4>
          <p className="mt-1 text-xs leading-5 text-slate-600">{definition.from} submits, {definition.to} accepts or returns it with structured reasons. Readiness: <strong className="text-slate-800">{readiness.label}</strong>.</p>
        </div>
        <HandoverStatusChip status={handover.status} />
      </div>

      {handover.status === 'returned' && returnedReasons.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3" role="status">
          <p className="flex items-center gap-2 text-xs font-bold text-amber-900"><CornerUpLeft size={15} aria-hidden="true" /> Returned by {definition.to} {formatWhen(handover.decidedAt)}</p>
          <ul className="mt-2 space-y-1.5">{returnedReasons.map((reason) => <li key={reason.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"><span>• {reason.label}</span>{onNavigate && <button type="button" className={linkClass} onClick={() => onNavigate(reason.stage, reason.sectionId)}>Strengthen <ArrowRight size={12} aria-hidden="true" /></button>}</li>)}</ul>
        </div>
      )}

      {['draft', 'returned'].includes(handover.status) && (
        <div className="mt-3">
          {!eligible && criticalGaps.length > 0 && (
            <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="flex items-center gap-2 text-xs font-bold text-red-800"><AlertTriangle size={15} aria-hidden="true" /> Resolve {criticalGaps.length} critical {criticalGaps.length === 1 ? 'item' : 'items'} before submitting</p>
              <ul className="mt-2 space-y-1.5">{criticalGaps.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"><span>• {item.area}: {item.recommendedAction}</span>{onNavigate && item.stage && <button type="button" className={linkClass} onClick={() => onNavigate(item.stage, item.sectionId)}>Go <ArrowRight size={12} aria-hidden="true" /></button>}</li>)}</ul>
            </div>
          )}
          {eligible && readiness.gaps.length > 0 && <p className="mb-3 text-xs leading-5 text-slate-600">{readiness.gaps.length} non-critical {readiness.gaps.length === 1 ? 'gap travels' : 'gaps travel'} with the handover for joint follow-up.</p>}
          <button type="button" disabled={!eligible} onClick={() => act('submit')} className={primaryClass}><Send size={15} aria-hidden="true" />{handover.status === 'returned' ? `Resubmit to ${definition.to}` : `Submit to ${definition.to}`}</button>
        </div>
      )}

      {handover.status === 'submitted' && (
        <div className="mt-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-blue-800"><Clock3 size={15} aria-hidden="true" /> Submitted {formatWhen(handover.submittedAt)}, waiting for {definition.to} to review.</p>
          {!returning ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => act('accept')} className={primaryClass}><CheckCircle2 size={15} aria-hidden="true" />Accept handover</button>
              <button type="button" onClick={() => setReturning(true)} className={secondaryClass}><CornerUpLeft size={15} aria-hidden="true" />Return to {definition.from}</button>
              <button type="button" onClick={() => act('reopen')} className={secondaryClass}><RotateCcw size={15} aria-hidden="true" />Withdraw</button>
            </div>
          ) : (
            <fieldset className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <legend className="px-1 text-xs font-bold text-slate-800">Why is it being returned? Choose at least one reason.</legend>
              <div className="mt-2 flex flex-wrap gap-2">{handoverReturnReasons[gate].map((reason) => <button key={reason.id} type="button" aria-pressed={reasonIds.includes(reason.id)} onClick={() => toggleReason(reason.id)} className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000] ${reasonIds.includes(reason.id) ? 'border-[#e60000] bg-red-50 text-slate-900' : 'border-slate-300 bg-white text-slate-600'}`}>{reason.label}</button>)}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={!reasonIds.length} onClick={() => act('return', reasonIds)} className={primaryClass}><CornerUpLeft size={15} aria-hidden="true" />Return with {reasonIds.length || 'no'} {reasonIds.length === 1 ? 'reason' : 'reasons'}</button>
                <button type="button" onClick={() => { setReturning(false); setReasonIds([]) }} className={secondaryClass}>Cancel</button>
              </div>
            </fieldset>
          )}
        </div>
      )}

      {handover.status === 'accepted' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="flex items-center gap-2 text-xs font-bold text-emerald-800"><CheckCircle2 size={15} aria-hidden="true" /> Accepted by {definition.to} {formatWhen(handover.decidedAt)}{handover.returnCount ? ` after ${handover.returnCount} ${handover.returnCount === 1 ? 'return' : 'returns'}` : ' first time'}.</p>
          <button type="button" onClick={() => act('reopen')} className={secondaryClass}><RotateCcw size={15} aria-hidden="true" />Reopen</button>
        </div>
      )}

      {handover.history.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-bold text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e60000]">Handover history ({handover.history.length})</summary>
          <ol className="mt-2 space-y-1 text-xs text-slate-600">{[...handover.history].reverse().map((entry) => <li key={`${entry.action}-${entry.at}`}>{formatWhen(entry.at)} · {{ submit: 'Submitted', accept: 'Accepted', return: 'Returned', reopen: 'Reopened' }[entry.action]}{entry.reasonIds?.length ? `: ${returnReasonsFor(gate, entry.reasonIds).map((item) => item.label).join('; ')}` : ''}</li>)}</ol>
        </details>
      )}
    </section>
  )
}

export function ReturnedHandoverBanner({ onNavigate }) {
  const { state } = useJourney()
  const returned = handoverGates.filter((gate) => state.handovers[gate.id]?.status === 'returned')
  if (!returned.length) return null
  return (
    <div className="mt-3 space-y-2">
      {returned.map((gate) => (
        <div key={gate.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5" role="status">
          <p className="text-sm text-slate-800"><strong>{gate.to} returned the {gate.label} handover.</strong> {returnReasonsFor(gate.id, state.handovers[gate.id].returnReasonIds).map((item) => item.label).join('; ')}</p>
          <button type="button" onClick={() => onNavigate(gate.toStage, gate.toStage === 'presales' ? 'context' : 'handover')} className={linkClass}>Review handover <ArrowRight size={12} aria-hidden="true" /></button>
        </div>
      ))}
    </div>
  )
}

export default HandoverGate
