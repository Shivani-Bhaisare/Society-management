'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import {
  Search, Upload, ChevronLeft, ChevronRight, Eye, Download, EllipsisVertical, Folder, FileText, Trash2, CheckCircle2, X,
} from 'lucide-react'
import { Card } from '@/Components/ui'
import UploadDocumentModal, { type DocumentPayload } from '@/Components/AdduploadDocumentsModal'

/* ---------- Animation ---------- */

// Smooth "expo-out" curve: starts fast, settles softly
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

// Replays every time a section enters the screen (set once: true to play only once)
const VIEWPORT = { once: false, amount: 0.15 }

// Container: children appear one after another
const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
}

// Each child fades in while moving up and scaling slightly
const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: EASE },
  },
}

/* ---------- Pagination (same as committee page) ---------- */
const PAGE_SIZE = 10 // 10 documents per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10 // at most 10 page number buttons at a time

/* ---------- Types ---------- */
type Category = 'Legal' | 'Finance' | 'Society' | 'Meeting' | 'Vendor' | 'Maintenance'

type DocRow = {
  id: number
  name: string
  category: Category
  by: string
  date: string
  size: string
  url?: string // local preview/download link of the newly uploaded document
}

type FolderRow = {
  label: string
  count: number
  cat: Category | 'All'
}

// State of the three-dot dropdown (which row is open and where to draw it)
type RowMenu = { id: number; top: number; left: number }

// Which popup is open (null = none)
type ModalState =
  | { type: 'view'; doc: DocRow }
  | { type: 'delete'; doc: DocRow }
  | null

// Dropdown size used for positioning
const MENU_WIDTH = 184
const MENU_HEIGHT = 130

/* ---------- Data (replace with API later) ---------- */
const baseFolders: FolderRow[] = [
  { label: 'All Documents', count: 48, cat: 'All' },
  { label: 'Society Documents', count: 12, cat: 'Society' },
  { label: 'Legal Documents', count: 8, cat: 'Legal' },
  { label: 'Financial Documents', count: 10, cat: 'Finance' },
  { label: 'Meeting Minutes', count: 6, cat: 'Meeting' },
  { label: 'Vendor Contracts', count: 7, cat: 'Vendor' },
  { label: 'Maintenance Docs', count: 5, cat: 'Maintenance' },
]

const initialDocs: DocRow[] = [
  { id: 1, name: 'Society Registration.pdf', category: 'Legal', by: 'Admin', date: '02 Oct 2026', size: '2.4 MB' },
  { id: 2, name: 'Vendor Contract - Security.pdf', category: 'Vendor', by: 'Admin', date: '01 Oct 2026', size: '1.8 MB' },
  { id: 3, name: 'Maintenance Schedule.pdf', category: 'Maintenance', by: 'Ramesh Kumar', date: '29 Sep 2026', size: '1.2 MB' },
  { id: 4, name: 'Financial Statement.pdf', category: 'Finance', by: 'Admin', date: '25 Sep 2026', size: '3.1 MB' },
  { id: 5, name: 'Meeting Minutes - Sep.pdf', category: 'Meeting', by: 'Admin', date: '22 Sep 2026', size: '980 KB' },
]

const tabs: (Category | 'All')[] = ['All', 'Legal', 'Finance', 'Society', 'Meeting', 'Vendor']

/* ---------- Helpers ---------- */
const fmtSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

// Icon colour based on file type
const fileColor = (name: string) => {
  if (/\.pdf$/i.test(name)) return 'bg-red-500/15 text-red-400'
  if (/\.docx?$/i.test(name)) return 'bg-blue-500/15 text-blue-400'
  if (/\.xlsx?$/i.test(name)) return 'bg-emerald-500/15 text-emerald-400'
  return 'bg-amber-500/15 text-amber-400'
}

/* ---------- Shared styles (same as dashboard) ---------- */
const th = 'bg-white/[0.04] px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md'
const td = 'border-t border-[#272D39] px-2 py-2.5'

// Shared style of every plain item inside the 3-dot action menu
const menuItemCls =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-slate-300 transition-colors hover:bg-white/5'

/* ---------- Small pieces ---------- */
function FileIcon({ name }: { name: string }) {
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${fileColor(name)}`}>
      <FileText className="h-4 w-4" />
    </span>
  )
}

// Row actions: a single 3-dot button that opens the action menu (used in both the table and the phone cards)
function Actions({
  doc,
  menuOpen,
  onMore,
}: {
  doc: DocRow
  menuOpen: boolean
  onMore: (e: React.MouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      type="button"
      data-menu-btn
      title="More actions"
      aria-label={`Open actions menu for ${doc.name}`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={onMore}
      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-90 ${
        menuOpen ? 'bg-white/5 text-white' : ''
      }`}
    >
      <EllipsisVertical className="h-3.5 w-3.5" />
    </button>
  )
}

/* ---------- Shared popup parts ---------- */

// Popup shell: dark overlay + panel + header + close button (Esc and outside click also close it)
function Modal({
  title,
  sub,
  onClose,
  width = 'max-w-md',
  children,
}: {
  title: string
  sub?: string
  onClose: () => void
  width?: string
  children: React.ReactNode
}) {
  // Close on Esc + lock page scroll while the popup is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.3, ease: EASE }}
        className={`flex max-h-[90vh] w-full ${width} flex-col rounded-xl border border-[#272D39] bg-[#10131A] p-5 text-white shadow-2xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold">{title}</h2>
            {sub && <p className="truncate text-[11px] text-slate-400">{sub}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content (scrolls when long) */}
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">{children}</div>
      </motion.div>
    </motion.div>
  )
}

// One detail row (label on the left, value on the right)
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 text-[11px] first:border-t-0">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-slate-200">{value}</span>
    </div>
  )
}

/* ---------- View Details popup ---------- */

function ViewDocModal({ doc, onClose }: { doc: DocRow; onClose: () => void }) {
  return (
    <Modal title="Document Details" sub={doc.name} onClose={onClose} width="max-w-sm">
      {/* File */}
      <div className="flex items-center gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2">
        <FileIcon name={doc.name} />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{doc.name}</p>
          <p className="text-[10px] text-slate-400">{doc.size}</p>
        </div>
      </div>

      {/* Details */}
      <div className="mt-2 rounded-lg border border-[#272D39] bg-white/3 px-3">
        <DetailRow label="Document No." value={`#${doc.id}`} />
        <DetailRow label="Name" value={doc.name} />
        <DetailRow label="Category" value={doc.category} />
        <DetailRow label="Uploaded By" value={doc.by} />
        <DetailRow label="Date" value={doc.date} />
        <DetailRow label="Size" value={doc.size} />
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-[#272D39] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 active:scale-95"
        >
          Close
        </button>
        {/* Open file: only for a newly uploaded document (it has a local link) */}
        {doc.url && (
          <button
            type="button"
            onClick={() => window.open(doc.url, '_blank')}
            className="cursor-pointer rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            Open File
          </button>
        )}
      </div>
    </Modal>
  )
}

/* ---------- Delete confirm popup ---------- */

function DeleteDocConfirm({
  doc,
  onClose,
  onConfirm,
}: {
  doc: DocRow
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal title="Delete Document" sub="This action cannot be undone." onClose={onClose} width="max-w-sm">
      <p className="text-xs text-slate-300">
        Are you sure you want to delete{' '}
        <span className="font-semibold text-white">{doc.name}</span>?
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-[#272D39] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 active:scale-95"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="cursor-pointer rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-600 active:scale-95"
        >
          Delete
        </button>
      </div>
    </Modal>
  )
}

/* ---------- Page ---------- */
export default function DocumentsPage() {
  // Documents data + modal state
  const [items, setItems] = useState<DocRow[]>(initialDocs)
  const [showUploadModal, setShowUploadModal] = useState(false)

  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category | 'All'>('All')
  const [page, setPage] = useState(1)

  // Back to page 1 when the search or category changes
  useEffect(() => {
    setPage(1)
  }, [q, cat])

  // Popup that is open (null = closed) + success message
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState('')

  // Three-dot dropdown state
  const [menu, setMenu] = useState<RowMenu | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = () => setModal(null)

  // Hide the success message after 3 seconds
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  // Close the dropdown on outside click, Escape key or page scroll
  useEffect(() => {
    if (!menu) return

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      // Ignore clicks on the dropdown itself and on the three-dot buttons (they toggle on their own)
      if (menuRef.current?.contains(target) || target.closest('[data-menu-btn]')) return
      setMenu(null)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null)
    }
    const onScroll = () => setMenu(null)

    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [menu])

  // Add the new document from the modal to the table
  function handleSave(d: DocumentPayload) {
    const category = d.category as Category
    const newDoc: DocRow = {
      id: d.id,
      name: d.file.name,
      category,
      by: 'Admin',
      date: fmtDate(d.date),
      size: fmtSize(d.file.size),
      // Local preview link (use the server URL once the backend is ready)
      url: URL.createObjectURL(d.file),
    }
    setItems((prev) => [newDoc, ...prev])
    setPage(1) // new document is added at the top
  }

  // Download: a newly uploaded document gets downloaded (replace with an API call later)
  const downloadDoc = (d: DocRow) => {
    setMenu(null)
    if (!d.url) {
      setToast('No file available to download (demo document)')
      return
    }
    const link = document.createElement('a')
    link.href = d.url
    link.download = d.name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setToast(`${d.name} downloaded`)
  }

  // Delete: removes the document (replace with an API call later)
  const handleDelete = () => {
    if (modal?.type !== 'delete') return
    const { doc } = modal
    setItems((prev) => prev.filter((x) => x.id !== doc.id))
    setToast(`${doc.name} deleted`)
    close()
  }

  // Three-dot click: toggle the dropdown under the clicked button (flips up near the bottom of the screen)
  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    if (menu?.id === id) {
      setMenu(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const openUp = rect.bottom + MENU_HEIGHT + 8 > window.innerHeight
    setMenu({
      id,
      top: openUp ? rect.top - MENU_HEIGHT - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - MENU_WIDTH),
    })
  }

  // The document the open dropdown belongs to
  const menuDoc = menu ? items.find((d) => d.id === menu.id) : null

  // Folder counts (follow upload and delete: demo base count - demo docs + current docs)
  const folders = useMemo(
    () =>
      baseFolders.map((f) => {
        const demo = f.cat === 'All' ? initialDocs.length : initialDocs.filter((d) => d.category === f.cat).length
        const now = f.cat === 'All' ? items.length : items.filter((d) => d.category === f.cat).length
        return { ...f, count: f.count - demo + now }
      }),
    [items],
  )

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return items.filter(
      (d) =>
        (cat === 'All' || d.category === cat) &&
        (term === '' || d.name.toLowerCase().includes(term) || d.by.toLowerCase().includes(term)),
    )
  }, [items, q, cat])

  // Pagination (on the filtered list)
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))

  // Keep the current page valid when the list gets shorter (e.g. after delete)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  // Only the rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Page number buttons, at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  )
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1)
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i)

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0
  const end = Math.min(page * PAGE_SIZE, list.length)

  // Same pagination bar for the desktop table and the phone cards
  const pagination = (
                    <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} documents
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              {pages.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                    p === page
                      ? 'border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white'
                      : 'border-[#272D39] hover:bg-white/5'
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      {/* Header */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">Documents</h1>
          <p className="text-xs text-slate-400">Centralized storage for society documents</p>
        </motion.div>
        {/* Primary button: opens the Upload Document modal */}
        <motion.div variants={item}>
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" /> Upload Document
          </button>
        </motion.div>
      </motion.div>

      {/* Tabs + Search */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0">
          {tabs.map((t) => (
            <motion.button
              key={t}
              variants={item}
              type="button"
              onClick={() => setCat(t)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                cat === t
                  ? 'border-transparent bg-gradient-to-r from-[#6C63FF] to-[#4DA3FF] text-white'
                  : 'border-[#272D39] bg-[#10131A] text-slate-300 hover:bg-white/5'
              }`}
            >
              {t}
            </motion.button>
          ))}
        </div>

        <motion.div variants={item} className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search documents..."
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </motion.div>
      </motion.div>

      {/* Folders + Documents */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_1fr]"
      >
        {/* Folders: phone/tablet = horizontal scroll, desktop = vertical list */}
        <motion.div variants={item} className="self-start rounded-xl border border-[#272D39] bg-[#10131A] p-2">
          <div className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {folders.map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={() => setCat(f.cat)}
                className={`flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs transition-colors ${
                  cat === f.cat ? 'bg-[#6D5EF5]/20 text-white' : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <Folder className="h-4 w-4 fill-amber-400/80 text-amber-400" />
                  {f.label}
                </span>
                <span className="text-[10px] text-slate-400">{f.count}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <div className="min-w-0">
          {/* Desktop / tablet: table */}
          <motion.div variants={item} className="hidden md:block">
            <Card title="All Documents" sub={`${list.length} documents`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[11px]">
                  <thead className="text-slate-400">
                    <tr>
                      <th className={th}>Document</th>
                      <th className={th}>Category</th>
                      <th className={th}>Uploaded By</th>
                      <th className={th}>Date</th>
                      <th className={th}>Size</th>
                      <th className={th}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((d) => (
                      <tr key={d.id} className="hover:bg-white/[0.02]">
                        <td className={td}>
                          <span className="flex items-center gap-3">
                            <FileIcon name={d.name} />
                            <span className="font-medium">{d.name}</span>
                          </span>
                        </td>
                        <td className={`${td} text-slate-400`}>{d.category}</td>
                        <td className={`${td} text-slate-400`}>{d.by}</td>
                        <td className={`${td} text-slate-400`}>{d.date}</td>
                        <td className={`${td} text-slate-400`}>{d.size}</td>
                        <td className={td}>
                          <Actions
                            doc={d}
                            menuOpen={menu?.id === d.id}
                            onMore={(e) => toggleMenu(e, d.id)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination}
            </Card>
          </motion.div>

          {/* Phone: cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {pageRows.map((d) => (
              <motion.div
                key={d.id}
                variants={item}
                className="rounded-xl border border-[#272D39] bg-[#10131A] p-4"
              >
                <div className="flex items-center gap-3">
                  <FileIcon name={d.name} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{d.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{d.category}</p>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <dt className="text-slate-500">Uploaded By</dt>
                    <dd className="mt-0.5 text-slate-300">{d.by}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Date</dt>
                    <dd className="mt-0.5 text-slate-300">{d.date}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Size</dt>
                    <dd className="mt-0.5 text-slate-300">{d.size}</dd>
                  </div>
                </dl>

                <div className="mt-3 flex justify-end border-t border-[#272D39] pt-2">
                  <Actions
                    doc={d}
                    menuOpen={menu?.id === d.id}
                    onMore={(e) => toggleMenu(e, d.id)}
                  />
                </div>
              </motion.div>
            ))}
            {list.length > 0 && pagination}
          </div>

          {/* Empty state */}
          {list.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#272D39] p-10 text-center text-xs text-slate-400">
              No documents found.
            </div>
          )}
        </div>
      </motion.div>

      {/* Three-dot dropdown: fixed position so the table's overflow does not clip it */}
      {menu && menuDoc && (
        <div
          ref={menuRef}
          role="menu"
          style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
          className="fixed z-50 overflow-hidden rounded-lg border border-[#272D39] bg-[#10131A] p-1 text-[11px] shadow-xl shadow-black/40"
        >
          {/* View details: opens the details popup */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setModal({ type: 'view', doc: menuDoc })
              setMenu(null)
            }}
            className={menuItemCls}
          >
            <Eye className="h-3.5 w-3.5" /> View Details
          </button>

          {/* Download the document */}
          <button
            type="button"
            role="menuitem"
            onClick={() => downloadDoc(menuDoc)}
            className={menuItemCls}
          >
            <Download className="h-3.5 w-3.5" /> Download
          </button>

          {/* Delete: opens the confirm popup */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setModal({ type: 'delete', doc: menuDoc })
              setMenu(null)
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-red-400 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      )}

      {/* Upload Document modal */}
      <UploadDocumentModal
        open={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSave={handleSave}
      />

      {/* Popups */}
      <AnimatePresence>
        {modal?.type === 'view' && (
          <ViewDocModal key={`view-${modal.doc.id}`} doc={modal.doc} onClose={close} />
        )}

        {modal?.type === 'delete' && (
          <DeleteDocConfirm
            key={`delete-${modal.doc.id}`}
            doc={modal.doc}
            onClose={close}
            onConfirm={handleDelete}
          />
        )}
      </AnimatePresence>

      {/* Success message */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="fixed right-4 top-20 z-80 flex max-w-[90vw] items-center gap-2 rounded-lg border border-emerald-500/30 bg-[#10131A] px-4 py-3 text-xs text-emerald-400 shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}