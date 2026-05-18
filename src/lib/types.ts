export type UserRole = 'admin' | 'frontseller' | 'upseller'

export type PipelineStage =
  | 'no_contact' | 'followup' | 'followup_later'
  | 'ready_for_upsell'
  | 'upsell_in_progress' | 'upsell_won' | 'upsell_lost'
  | 'won' | 'lost'

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected'

export type PaymentStatus = 'full' | 'partial'
export type DeductionAgent = 'frontseller' | 'upseller'
export type UpsellPaymentStatus = 'pending' | 'paid'

export interface UpsellServiceItem {
  service: string
  amount: number
}

export interface NoteEntry {
  text: string
  author: string
  created_at: string
}

export type LeadQuality = 'good' | 'average' | 'bad'
export type LeadSource = 'smm' | 'ppc' | 'cold' | 'other'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  monthly_target: number | null
  created_at: string
}

export interface Client {
  id: string
  rep_id: string
  upseller_id: string | null
  name: string
  phone: string
  email: string
  company: string | null
  budget: number | null
  stage: PipelineStage
  notes: string | null
  service_notes: string | null
  services: string[] | null
  upsell_services: string[] | null
  upsell_service_items: UpsellServiceItem[] | null
  payment_status: PaymentStatus | null
  paid_amount: number | null
  refund_amount: number | null
  chargeback_amount: number | null
  refund_agent: DeductionAgent | null
  chargeback_agent: DeductionAgent | null
  upsell_payment_status: UpsellPaymentStatus | null
  lead_quality: LeadQuality | null
  lead_source: LeadSource | null
  followup_date: string | null
  notes_log: NoteEntry[] | null
  handoff_note: string | null
  created_at: string
  updated_at: string
  rep?: Profile
  upseller?: Profile
}

export interface QuoteItem {
  id: string
  quote_id: string
  product_name: string
  quantity: number
  unit_price: number
}

export interface Quote {
  id: string
  client_id: string
  rep_id: string
  upseller_id: string | null
  status: QuoteStatus
  notes: string | null
  total: number
  created_at: string
  updated_at: string
  items?: QuoteItem[]
  client?: Client
}

// Stage groups
export const FRONTSELLER_STAGES: { value: PipelineStage; label: string }[] = [
  { value: 'no_contact',     label: 'No Contact' },
  { value: 'followup',       label: 'Followup' },
  { value: 'followup_later', label: 'Followup Later' },
  { value: 'ready_for_upsell', label: 'Won' },
  { value: 'lost',           label: 'Lost' },
]

export const UPSELLER_STAGES: { value: PipelineStage; label: string }[] = [
  { value: 'ready_for_upsell',  label: 'Ready for Upsell' },
  { value: 'upsell_in_progress', label: 'In Progress' },
  { value: 'upsell_won',        label: 'Project Done' },
  { value: 'upsell_lost',       label: 'Lost' },
]

export const ALL_STAGES: { value: PipelineStage; label: string }[] = [
  { value: 'no_contact',        label: 'No Contact' },
  { value: 'followup',          label: 'Followup' },
  { value: 'followup_later',    label: 'Followup Later' },
  { value: 'ready_for_upsell',  label: 'Ready for Upsell' },
  { value: 'upsell_in_progress', label: 'Upsell: In Progress' },
  { value: 'upsell_won',        label: 'Upsell: Won' },
  { value: 'upsell_lost',       label: 'Upsell: Lost' },
  { value: 'won',               label: 'Won' },
  { value: 'lost',              label: 'Lost' },
]

export const PIPELINE_STAGES = ALL_STAGES

export const UPSELL_STAGE_VALUES: PipelineStage[] = [
  'ready_for_upsell', 'upsell_in_progress', 'upsell_won', 'upsell_lost',
]

export const QUOTE_STATUSES: { value: QuoteStatus; label: string }[] = [
  { value: 'draft',    label: 'Draft' },
  { value: 'sent',     label: 'Sent' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
]

export const STAGE_COLORS: Record<PipelineStage, string> = {
  no_contact:        'bg-slate-100 text-slate-600',
  followup:          'bg-amber-100 text-amber-700',
  followup_later:    'bg-orange-100 text-orange-700',
  ready_for_upsell:  'bg-emerald-100 text-emerald-700',
  upsell_in_progress: 'bg-blue-100 text-blue-700',
  upsell_won:        'bg-emerald-100 text-emerald-700',
  upsell_lost:       'bg-red-100 text-red-700',
  won:               'bg-emerald-100 text-emerald-700',
  lost:              'bg-red-100 text-red-700',
}

export const LEAD_SOURCES: { value: LeadSource; label: string; color: string }[] = [
  { value: 'smm',    label: 'SMM',         color: 'bg-blue-100 text-blue-700' },
  { value: 'ppc',    label: 'PPC',        color: 'bg-purple-100 text-purple-700' },
  { value: 'cold',   label: 'Cold Call',  color: 'bg-slate-100 text-slate-600' },
  { value: 'other',  label: 'Other',      color: 'bg-amber-100 text-amber-700' },
]

export const QUOTE_STATUS_COLORS: Record<QuoteStatus, string> = {
  draft:    'bg-gray-100 text-gray-700',
  sent:     'bg-blue-100 text-blue-700',
  accepted: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
}

export function stagesForRole(role: UserRole) {
  if (role === 'frontseller') return FRONTSELLER_STAGES
  if (role === 'upseller') return UPSELLER_STAGES
  return ALL_STAGES
}
