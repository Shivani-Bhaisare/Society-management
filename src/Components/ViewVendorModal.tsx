'use client'

import { useEffect, useState } from 'react'
import type { ElementType, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Eye, Pencil, User, Briefcase, FileText, ScrollText, Wrench, Wallet, Star, ShieldCheck,
  Download, ExternalLink, Plus, IndianRupee,
} from 'lucide-react'

/* ---------- Types ---------- */

type FileRef = { name: string; meta: string; url?: string }
export type ContractRecord = {
  id: string; period: string; details?: string; amount?: string; status?: string
}
export type PaymentRecord = {
  id: string; invoice: string; period: string; date: string; amount: string; status: string
}
export type VendorDocument = {
  id: string; name: string; type: string; size: string; uploaded: string; url?: string
}
export type VendorReview = {
  id: string; date: string; reviewer: string; note: string; rating: number; sla?: string
}

export type VendorDetails = {
  id: string
  name: string
  category: string
  contactPerson?: string
  mobile?: string
  email?: string
  address?: string
  businessType?: string
  gstStatus?: string
  gstin?: string
  pan?: string
  contractStart?: string // already formatted, e.g. "01 Jan 2026"
  contractEnd?: string
  contractStatus?: string // "Active Contract" | "Expiring Soon" | "Inactive Contract"
  renewalReminder?: string
  amc?: string // "With AMC" | "Without AMC"
  amcStart?: string
  amcEnd?: string
  rating?: number
  evaluations?: number
  contracts?: ContractRecord[]
  payments?: PaymentRecord[]
  documents?: VendorDocument[]
  reviews?: VendorReview[]
  ratingSummary?: string
  netPaid?: string
  agreement?: FileRef
}

// Shape of one row in the Vendor Management table
type VendorRow = {
  id: string
  name: string
  contactPerson: string
  category: string
  mobile: string
  gstin: string
  contractPeriod: string
  contractStatus: string
  amc: string
  rating: number
}

// Converts a table row into modal data.
// Fields that are not in the table show "-" until the API provides them
export const toVendorDetails = (v: VendorRow): VendorDetails => {
  const [contractStart = '', contractEnd = ''] = v.contractPeriod.split(' - ')
  return {
    id: v.id,
    name: v.name,
    category: v.category,
    contactPerson: v.contactPerson,
    mobile: v.mobile,
    gstin: v.gstin,
    contractStart,
    contractEnd,
    contractStatus: v.contractStatus,
    amc: v.amc,
    rating: v.rating,
  }
}

/* ---------- Sample data from Figma (used until the API sends these fields) ---------- */

const SAMPLE = {
  renewalReminder: '36 days remaining',
  amcStart: '01 Jan 2026',
  amcEnd: '31 Dec 2026',
  agreement: {
    name: 'SecureTech_MannedGuarding_Agreement_2026.pdf',
    meta: 'Linked from Document Management · DMS-2026-0104',
  } as FileRef,
  contracts: [
    { id: 'CNT-2026-001', period: '01 Jan 2026 – 31 Dec 2026', details: 'Monthly', amount: '₹21,60,000 / yr', status: 'Active Contract' },
    { id: 'CNT-2025-001', period: '01 Jan 2025 – 31 Dec 2025', details: 'Monthly', amount: '₹19,80,000 / yr', status: 'Expired' },
  ] as ContractRecord[],
  netPaid: '₹3,52,800',
  payments: [
    { id: 'ERP-PV-2026-1104', invoice: 'ST/26-27/0841', period: 'Oct 2026 Retainer & AMC', date: '05 Nov 2026 · NEFT', amount: '₹1,76,400', status: 'Settled' },
    { id: 'ERP-PV-2026-1002', invoice: 'ST/26-27/0841', period: 'Oct 2026 Retainer & AMC', date: '05 Nov 2026 · NEFT', amount: '₹1,76,400', status: 'Settled' },
    { id: 'ERP-PV-2026-1002', invoice: 'ST/26-27/0841', period: 'Oct 2026 Retainer & AMC', date: '05 Nov 2026 · NEFT', amount: '₹1,76,400', status: 'Settled' },
  ] as PaymentRecord[],
  ratingSummary: 'Consistent gate discipline, night patrol adherence, and sub-10-minute incident escalation.',
  reviews: [
    { id: 'EVAL-101', date: '15 Oct 2026', reviewer: 'Arjun Mehta (Estate Manager)', note: 'Zero missed night-shift handovers in Q3 2026.', rating: 4.8, sla: '98%' },
    { id: 'EVAL-102', date: '25 Oct 2026', reviewer: 'R. Deshpande (Security Committee)', note: 'Prompt CCTV camera replacement in Tower B basement.', rating: 4.8, sla: '98%' },
  ] as VendorReview[],
  documents: [
    { id: 'DMS-2026-0104', name: 'Manned Guarding Service Agreement 2026.pdf', type: 'Service Agreement', size: '1.8 MB', uploaded: '02 Jan 2026' },
    { id: 'DMS-2026-0108', name: 'CCTV & Boom Barrier AMC Schedule', type: 'AMC Contract', size: '1.8 MB', uploaded: '02 Jan 2026' },
    { id: 'DMS-2026-0111', name: 'PSARA License & GST Registration Certificate', type: 'Compliance & License', size: '1.8 MB', uploaded: '02 Jan 2026' },
  ] as VendorDocument[],
}

/* ---------- Config ---------- */

const TABS = [
  'Overview', 'Contracts & Agreements', 'AMC Details', 'Payment History', 'Rating', 'Documents',
] as const

type Tab = (typeof TABS)[number]

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

const VALUE_TONE = {
  default: 'text-white',
  cyan: 'text-cyan-400',
  amber: 'text-amber-400',
  green: 'text-emerald-400',
  red: 'text-red-400',
} as const

type Tone = keyof typeof VALUE_TONE

const contractTone = (status?: string): Tone => {
  if (status === 'Active Contract') return 'green'
  if (status === 'Expiring Soon') return 'amber'
  if (status === 'Inactive Contract') return 'red'
  return 'default'
}

/* ---------- Small UI parts (same style as ViewVehicleModal) ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

function Section({
  icon: Icon, title, children,
}: { icon: ElementType; title: string; children: ReactNode }) {
  return (
    <div className="border-t border-[#272D39] pt-4 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function DetailsCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">{children}</div>
  )
}

function Row({
  label, value, tone = 'default',
}: { label: string; value?: string; tone?: Tone }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 first:border-t-0 sm:py-2.5">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className={`min-w-0 wrap-break-word text-right text-[11px] font-semibold sm:text-xs ${VALUE_TONE[tone]}`}>
        {value || '-'}
      </span>
    </div>
  )
}

function SummaryBox({
  label, value, sub, valueTone = 'default', subTone = 'text-slate-400',
}: { label: string; value: ReactNode; sub: string; valueTone?: Tone; subTone?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5">
      <p className="text-[9px] text-slate-500">{label}</p>
      <div className={`mt-1 text-[10px] font-semibold sm:text-[11px] ${VALUE_TONE[valueTone]}`}>{value}</div>
      <p className={`mt-1 text-[9px] ${subTone}`}>{sub}</p>
    </div>
  )
}

const PILL_BTN =
  'flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90'
const GRADIENT = 'bg-linear-to-r from-[#8B5CF6] to-[#38A3F8]'

function AgreementRow({ file }: { file: FileRef }) {
  const cls = `${PILL_BTN} bg-[#2563EB]`
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5">
      <div className="flex min-w-0 items-start gap-2">
        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
        <div className="min-w-0">
          <p className="break-all text-[10px] text-white sm:text-[11px]">{file.name}</p>
          <p className="mt-0.5 text-[9px] text-slate-400">{file.meta}</p>
        </div>
      </div>
      {file.url ? (
        <a href={file.url} download className={cls}>
          Download <Download className="h-3 w-3" />
        </a>
      ) : (
        <button type="button" className={cls}>
          Download <Download className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

const inputCls =
  'w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-[11px] text-white outline-none placeholder:text-slate-500 focus:border-[#2563EB]'

function ReviewForm({
  vendorName, onCancel, onSave,
}: { vendorName: string; onCancel: () => void; onSave: (note: string, rating: number) => void }) {
  const [name, setName] = useState(vendorName)
  const [note, setNote] = useState('')
  const [rating, setRating] = useState(0)
  const [submitted, setSubmitted] = useState(false)

  const save = () => {
    setSubmitted(true)
    if (!name.trim() || !note.trim() || !rating) return
    onSave(note.trim(), rating)
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
      <p className="text-[11px] font-semibold">Record Performance Evaluation</p>
      <label className="flex flex-col gap-1.5 text-[10px] font-semibold">
        Vendor Name
        <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        {submitted && !name.trim() && (
          <span className="text-[9px] font-normal text-red-400">Vendor name is required</span>
        )}
      </label>
      <label className="flex flex-col gap-1.5 text-[10px] font-semibold">
        Performance Notes
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Write performance notes..."
          className={`${inputCls} resize-none font-normal`}
        />
        {submitted && !note.trim() && (
          <span className="text-[9px] font-normal text-red-400">Performance notes are required</span>
        )}
      </label>
      <div>
        <p className="mb-1.5 text-[10px] font-semibold">Performance Rating</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-pressed={rating === n}
                className={`flex h-7 cursor-pointer items-center gap-0.5 rounded-md border px-1.5 text-[10px] ${
                  rating === n ? 'border-[#2563EB] bg-[#2563EB]/15' : 'border-[#272D39] hover:bg-white/5'
                }`}
              >
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {n}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className={`${PILL_BTN} bg-white px-4 text-slate-900!`}>
              Cancel
            </button>
            <button type="button" onClick={save} className={`${PILL_BTN} ${GRADIENT}`}>
              Save Performance Review
            </button>
          </div>
        </div>
        {submitted && !rating && (
          <p className="mt-1.5 text-[9px] text-red-400">Please select a rating</p>
        )}
      </div>
    </div>
  )
}

/* ---------- Tab content ---------- */

function TabContent({
  tab, vendor: v, reviews, addReview, adding, setAdding,
}: {
  tab: Tab
  vendor: VendorDetails
  reviews: VendorReview[]
  addReview: (note: string, rating: number) => void
  adding: boolean
  setAdding: (value: boolean) => void
}) {
  const ratingText = v.rating ? `${v.rating}/5` : 'Not rated'
  const evaluationText =
    v.evaluations != null
      ? `Based on ${v.evaluations} evaluation${v.evaluations === 1 ? '' : 's'}`
      : 'Evaluations not available'

  switch (tab) {
    case 'Overview':
      return (
        <>
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
            <SummaryBox
              label="Contract Period"
              value={[v.contractStart, v.contractEnd].filter(Boolean).join(' – ') || '-'}
              sub={v.contractStatus || '-'}
              subTone={VALUE_TONE[contractTone(v.contractStatus)]}
            />
            <SummaryBox
              label="AMC Coverage"
              value={v.amc || '-'}
              valueTone="cyan"
              sub={v.amcEnd ? `Valid until ${v.amcEnd}` : 'Validity not available'}
            />
            <SummaryBox
              label="Performance Rating"
              value={
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {ratingText}
                </span>
              }
              sub={evaluationText}
            />
          </div>

          <Section icon={User} title="Vendor Profile & Contact Details">
            <DetailsCard>
              <Row label="Vendor Name" value={v.name} tone="cyan" />
              <Row label="Vendor ID" value={v.id} />
              <Row label="Service Category" value={v.category} />
              <Row label="Contact Person" value={v.contactPerson} />
              <Row label="Contact Number" value={v.mobile} />
              <Row label="Email Address" value={v.email} />
              <Row label="Office Address" value={v.address} tone="amber" />
            </DetailsCard>
          </Section>

          <Section icon={Briefcase} title="Business & Tax Compliance Details">
            <DetailsCard>
              <Row label="Business Type" value={v.businessType} />
              <Row label="GST Registration Status" value={v.gstStatus} />
              <Row label="GSTIN" value={v.gstin} tone="cyan" />
              <Row label="PAN Number" value={v.pan} tone="amber" />
              <div className="flex items-start gap-2 border-t border-[#272D39] py-2 text-[10px] text-slate-300">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                GSTIN & PAN uniqueness is enforced across the SocietyOS vendor registry to prevent
                duplicate vendor onboarding.
              </div>
            </DetailsCard>
          </Section>
        </>
      )

    case 'Contracts & Agreements':
      return (
        <>
          <Section icon={ScrollText} title="Current Contract & Renewal Schedule">
            <DetailsCard>
              <Row label="Start Date" value={v.contractStart} tone="cyan" />
              <Row label="End Date" value={v.contractEnd} />
              <Row label="Renewal Reminder" value={v.renewalReminder ?? SAMPLE.renewalReminder} />
              <Row label="Status" value={v.contractStatus} tone={contractTone(v.contractStatus)} />
              <AgreementRow file={v.agreement ?? SAMPLE.agreement} />
            </DetailsCard>
          </Section>
          <Section icon={FileText} title="Historical & Active Contract Log">
            <div className="flex flex-col gap-2">
              {(v.contracts ?? SAMPLE.contracts).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold">{c.id}</p>
                    <p className="mt-1 text-[9px] text-slate-400">
                      {[c.period, c.details].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-semibold">{c.amount}</p>
                    <p className={`mt-1 text-[9px] ${c.status === 'Expired' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {c.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </>
      )

    case 'AMC Details':
      return (
        <Section icon={Wrench} title="Annual Maintenance Contract (AMC)">
          {v.amc === 'Without AMC' ? (
            <DetailsCard>
              <Row label="AMC Status" value={v.amc} tone="cyan" />
            </DetailsCard>
          ) : (
            <DetailsCard>
              <Row label="AMC Start Date" value={v.amcStart ?? SAMPLE.amcStart} />
              <Row label="AMC End Date" value={v.amcEnd ?? SAMPLE.amcEnd} />
              <Row label="AMC Status" value={v.amc} tone="cyan" />
              <Row label="Status" value={v.contractStatus} tone={contractTone(v.contractStatus)} />
              <AgreementRow file={v.agreement ?? SAMPLE.agreement} />
            </DetailsCard>
          )}
        </Section>
      )

    case 'Payment History': {
      const payments = v.payments ?? SAMPLE.payments
      return (
        <Section icon={Wallet} title="Payment History">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] p-3 min-[420px]:flex-row min-[420px]:justify-between">
              <div className="flex min-w-0 items-start gap-2">
                <IndianRupee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <div>
                  <p className="text-[11px] font-semibold">Linked from SocietyOS Accounting ERP</p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    Vouchers, TDS deductions, and settlements are synced read-only from the central Accounting ERP ledger.
                  </p>
                </div>
              </div>
              <div className="shrink-0 min-[420px]:text-right">
                <p className="text-[11px] font-semibold">{v.netPaid ?? SAMPLE.netPaid}</p>
                <p className="mt-1 text-[10px] text-slate-400">Recorded Net Paid</p>
              </div>
            </div>
            {payments.length ? (
              <div className="overflow-x-auto rounded-lg border border-[#272D39] [scrollbar-width:thin]">
                <table className="w-full min-w-140 border-collapse text-left">
                  <thead>
                    <tr className="bg-white/3">
                      {['ERP Vendor', 'Invoice & Period', 'Payment Date', 'Amount', 'Status'].map((h) => (
                        <th key={h} className="whitespace-nowrap px-3 py-3 text-[9px] font-semibold uppercase text-slate-400">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p, i) => (
                      <tr key={`${p.id}-${i}`} className="border-t border-[#272D39]">
                        <td className="whitespace-nowrap px-3 py-2.5 text-[10px]">{p.id}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <p className="text-[10px] font-semibold text-cyan-400">{p.invoice}</p>
                          <p className="mt-0.5 text-[9px] text-slate-400">{p.period}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[10px]">{p.date}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[10px]">{p.amount}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                            p.status === 'Settled' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-700'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${p.status === 'Settled' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-6 text-center text-[11px] text-slate-500">No payments recorded</p>
            )}
          </div>
        </Section>
      )
    }

    case 'Rating':
      return (
        <Section icon={Star} title={adding ? 'Performance Rating' : 'Performance & Rating'}>
          <div className="flex flex-col gap-2.5">
            {adding ? (
              <ReviewForm
                vendorName={v.name}
                onCancel={() => setAdding(false)}
                onSave={(note, rating) => {
                  addReview(note, rating)
                  setAdding(false)
                }}
              />
            ) : (
              <>
                <div className="flex justify-end">
                  <button type="button" onClick={() => setAdding(true)} className={`${PILL_BTN} ${GRADIENT} px-4 py-2`}>
                    <Plus className="h-3 w-3" /> Add Review
                  </button>
                </div>
                <div className="rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold">Evaluation-Derived Overall Score</p>
                    <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {v.rating ? `${v.rating.toFixed(1)}/5.0` : 'Not rated'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[9px] text-slate-400">{v.ratingSummary ?? SAMPLE.ratingSummary}</p>
                </div>
              </>
            )}
            {reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-[10px]">
                    <span className="font-semibold text-cyan-400">{r.id}</span>
                    <span className="text-slate-500"> · </span>
                    <span className="font-semibold">{r.date}</span>
                    <span className="text-slate-500"> · </span>
                    <span className="text-slate-300">{r.reviewer}</span>
                  </p>
                  <span className="flex shrink-0 items-center gap-1 text-[10px]">
                    {r.sla && <span className="text-slate-300">SLA: {r.sla}</span>}
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span className="font-semibold">{r.rating.toFixed(1)}</span>
                  </span>
                </div>
                <p className="mt-1.5 break-words text-[9px] text-slate-400">{r.note}</p>
              </div>
            ))}
          </div>
        </Section>
      )

    case 'Documents':
      return (
        <Section icon={FileText} title="Vendor Documents">
          <div className="flex flex-col gap-2.5">
            <div className="rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] p-3">
              <p className="text-[11px] font-semibold">Central Document Management Links</p>
              <p className="mt-1 text-[9px] text-slate-400">
                Files listed below reference canonical records stored in SocietyOS Document Management without creating duplicate copies.
              </p>
            </div>
            {(v.documents ?? SAMPLE.documents).map((d) => (
              <div key={d.id} className="flex flex-col gap-2 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
                <div className="flex min-w-0 items-start gap-2">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-[11px]">{d.name}</p>
                    <p className="mt-1 text-[9px] text-slate-400">
                      <span className="font-semibold text-cyan-400">{d.id}</span> ·{' '}
                      <span className="font-semibold text-white">{d.type}</span> · {d.size} · Uploaded {d.uploaded}
                    </p>
                  </div>
                </div>
                {d.url ? (
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className={`${PILL_BTN} ${GRADIENT}`}>
                    View Documents <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <button type="button" className={`${PILL_BTN} ${GRADIENT}`}>
                    View Documents <ExternalLink className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Section>
      )
  }
}

/* ---------- Modal ---------- */

type Props = {
  open: boolean
  onClose: () => void
  onEdit?: (vendor: VendorDetails) => void
  vendor: VendorDetails | null
}

export default function ViewVendorModal({ open, vendor, onClose, onEdit }: Props) {
  return (
    <AnimatePresence>
      {open && vendor && (
        <Body key={vendor.id} vendor={vendor} onClose={onClose} onEdit={onEdit} />
      )}
    </AnimatePresence>
  )
}

function Body({
  vendor, onClose, onEdit,
}: {
  vendor: VendorDetails
  onClose: () => void
  onEdit?: (vendor: VendorDetails) => void
}) {
  const [tab, setTab] = useState<Tab>('Overview')
  const [adding, setAdding] = useState(false) // add review form
  const [reviews, setReviews] = useState<VendorReview[]>(vendor.reviews ?? SAMPLE.reviews)

  const addReview = (note: string, rating: number) => {
    // TODO: add API call here
    setReviews((prev) => [
      {
        id: `EVAL-${101 + prev.length}`,
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        reviewer: 'You',
        note,
        rating,
      },
      ...prev,
    ])
  }

  // Lock background page scroll while the modal is open + close on Esc
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.overflow
    const prevBody = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prevHtml
      body.style.overflow = prevBody
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{vendor.name}</h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {[vendor.id, vendor.category].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs (scroll sideways on small screens) */}
        <div
          role="tablist"
          className={`mx-3.5 flex shrink-0 gap-1 overflow-x-auto border-b border-[#272D39] sm:mx-4 lg:mx-5 ${noScrollbar}`}
        >
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tab}
              onClick={() => setTab(t)}
              className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-2.5 py-2 text-[10px] font-semibold transition-colors sm:text-[11px] ${
                t === tab
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className={`mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <motion.div
            key={tab}
            role="tabpanel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col gap-4 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4"
          >
            <TabContent
              tab={tab}
              vendor={vendor}
              reviews={reviews}
              addReview={addReview}
              adding={adding}
              setAdding={setAdding}
            />
          </motion.div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(vendor)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Vendor
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}