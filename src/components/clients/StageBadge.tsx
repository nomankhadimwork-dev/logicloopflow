import type { PipelineStage, QuoteStatus } from '@/lib/types'
import { STAGE_COLORS, QUOTE_STATUS_COLORS, PIPELINE_STAGES, QUOTE_STATUSES } from '@/lib/types'

export function StageBadge({
  stage,
  stages,
}: {
  stage: PipelineStage
  stages?: { value: string; label: string }[]
}) {
  const lookup = stages ?? PIPELINE_STAGES
  const label = lookup.find(s => s.value === stage)?.label ?? stage
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STAGE_COLORS[stage]}`}>
      {label}
    </span>
  )
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const label = QUOTE_STATUSES.find(s => s.value === status)?.label ?? status
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${QUOTE_STATUS_COLORS[status]}`}>
      {label}
    </span>
  )
}
