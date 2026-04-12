import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'framer-motion'
import { Library, Plus, Loader2, FileText, ArrowRight } from 'lucide-react'
import { contractService } from '../services/services'
import { api } from '../lib/axios'
import { useUIStore } from '../stores/uiStore'
import { useNavigate } from 'react-router-dom'

type TemplateItem = {
  id: string
  title: string
  category: string
  clauseCount?: number
  creator?: {
    fullName?: string
  }
}

const CATEGORY_ORDER = ['nda', 'employment', 'vendor', 'investment', 'freelance', 'other'] as const

const CATEGORY_LABELS: Record<string, string> = {
  nda: 'NDA',
  employment: 'Employment',
  vendor: 'Vendor',
  investment: 'Investment',
  freelance: 'Freelance',
  other: 'Other',
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  nda: 'Fast confidentiality scaffolds for sensitive conversations and early diligence.',
  employment: 'Starting points for hires, incentives, notice periods, and responsibilities.',
  vendor: 'Commercial structures for service delivery, SLAs, procurement, and renewals.',
  investment: 'Templates that help frame rights, obligations, and governance terms early.',
  freelance: 'Lean engagement documents for independent work, milestones, and payment.',
  other: 'Reusable starting language for custom matters that do not fit a standard bucket.',
}

function getTemplateNarrative(template: TemplateItem) {
  const label = CATEGORY_LABELS[template.category] || 'Template'

  return `${label} starting point with ${template.clauseCount || 0} structured clauses, ready to branch, redline, and turn into a live negotiation workspace.`
}

export function TemplatesPage() {
  const { addToast } = useUIStore()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const [using, setUsing] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const { data: templates = [], isLoading, isError, error } = useQuery<TemplateItem[]>({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await api.get('/templates')
      return res.data.data
    },
  })

  async function handleUse(templateId: string, title: string) {
    setUsing(templateId)
    try {
      const contract = await contractService.create({ title: `${title} (from template)`, template_id: templateId })
      addToast({ type: 'success', message: 'Contract created from template' })
      navigate(`/contracts/${contract.id}`)
    } catch (err: any) {
      addToast({ type: 'error', message: 'Failed to use template' })
    } finally {
      setUsing(null)
    }
  }

  const extraCategories = Array.from(
    new Set(
      templates
        .map((template) => template.category || 'other')
        .filter((category) => !CATEGORY_ORDER.includes(category as (typeof CATEGORY_ORDER)[number]))
    )
  )

  const categorySequence = [...CATEGORY_ORDER, ...extraCategories]

  const groupedTemplates = categorySequence.map((category) => ({
    category,
    label: CATEGORY_LABELS[category] || category,
    description: CATEGORY_DESCRIPTIONS[category] || 'Reusable legal language for matters that need a more custom starting point.',
    items: templates.filter((template) => (template.category || 'other') === category),
  })).filter((group) => group.items.length > 0)

  const totalClauses = templates.reduce((sum, template) => sum + (template.clauseCount || 0), 0)
  const activeGroup = groupedTemplates.find((group) => group.category === selectedCategory) || groupedTemplates[0]

  useEffect(() => {
    if (!groupedTemplates.length) {
      setSelectedCategory(null)
      return
    }

    if (!selectedCategory || !groupedTemplates.some((group) => group.category === selectedCategory)) {
      setSelectedCategory(groupedTemplates[0].category)
    }
  }, [groupedTemplates, selectedCategory])

  return (
    <div className="templates-shell relative min-h-full overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="templates-grid" />
        <div className="templates-orb templates-orb-1" />
        <div className="templates-orb templates-orb-2" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">
        <div className="mb-8 flex flex-col gap-2 border-b border-border/70 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-text-primary md:text-4xl">Templates</h1>
            <p className="mt-2 font-sans text-sm text-text-secondary">
              Pick a template type and start from a cleaner first draft.
            </p>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-text-muted">
            {templates.length.toString().padStart(2, '0')} templates • {totalClauses.toString().padStart(2, '0')} clauses
          </p>
        </div>

        <section className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-8 self-start">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-text-muted">Browse by type</p>
            <div className="mt-5 space-y-2">
              {(isLoading ? CATEGORY_ORDER.slice(0, 4) : groupedTemplates.map((group) => group.category)).map((category) => {
                const count = groupedTemplates.find((group) => group.category === category)?.items.length || 0
                const isActive = !isLoading && selectedCategory === category

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`flex w-full items-center justify-between rounded-full border px-4 py-3 text-left font-sans text-sm transition-colors ${
                      isActive
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : 'border-border/70 bg-white/70 text-text-secondary hover:border-primary/30 hover:text-text-primary'
                    }`}
                  >
                    <span>{CATEGORY_LABELS[category] || category}</span>
                    <span className={`font-mono text-xs uppercase tracking-[0.18em] ${isActive ? 'text-white/75' : 'text-text-muted'}`}>
                      {isLoading ? '--' : count.toString().padStart(2, '0')}
                    </span>
                  </button>
                )
              })}
            </div>
          </aside>

          <div>
            {isLoading ? (
              <div className="space-y-12">
                {[1, 2].map((item) => (
                  <div key={item} className="grid gap-8 border-b border-border/60 pb-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
                    <div className="space-y-4">
                      <div className="h-3 w-28 animate-pulse rounded-full bg-border/50" />
                      <div className="h-10 w-2/3 animate-pulse rounded-full bg-border/40" />
                      <div className="h-4 w-full animate-pulse rounded-full bg-border/40" />
                      <div className="h-4 w-5/6 animate-pulse rounded-full bg-border/40" />
                      <div className="h-11 w-44 animate-pulse rounded-full bg-border/50" />
                    </div>
                    <div className="template-sheet relative h-[280px] animate-pulse overflow-hidden rounded-[30px] border border-border/70 bg-white/70" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="rounded-[32px] border border-border/70 bg-white/75 px-8 py-16 text-center shadow-sm backdrop-blur-md">
                <Library className="mx-auto h-10 w-10 text-text-muted" />
                <p className="mt-4 font-serif text-2xl text-text-primary">Could not load templates</p>
                <p className="mx-auto mt-3 max-w-xl font-sans text-base leading-7 text-text-secondary">
                  Your API request failed, so this page can look empty.
                </p>
                <p className="mx-auto mt-4 max-w-3xl font-mono text-xs text-text-muted break-all">
                  {String((error as any)?.message || error)}
                </p>
              </div>
            ) : templates.length === 0 ? (
              <div className="rounded-[32px] border border-border/70 bg-white/75 px-8 py-16 text-center shadow-sm backdrop-blur-md">
                <Library className="mx-auto h-10 w-10 text-text-muted" />
                <p className="mt-4 font-serif text-2xl text-text-primary">The shelf is empty.</p>
                <p className="mx-auto mt-3 max-w-xl font-sans text-base leading-7 text-text-secondary">
                  No templates are available yet. Once they are added, they will appear here as reusable starting language for new negotiations.
                </p>
              </div>
            ) : activeGroup ? (
              <section>
                <div className="grid gap-6 border-b border-border/70 pb-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.7fr)] lg:items-end">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary/70">
                      {activeGroup.items.length.toString().padStart(2, '0')} starting points
                    </p>
                    <h2 className="mt-3 font-serif text-4xl leading-tight text-text-primary md:text-5xl">
                      {activeGroup.label}
                    </h2>
                  </div>
                  <p className="max-w-xl font-sans text-base leading-7 text-text-secondary">
                    {activeGroup.description}
                  </p>
                </div>

                <div className="mt-8 space-y-10">
                  {activeGroup.items.map((template, index) => (
                    <motion.article
                      key={template.id}
                      className="grid gap-8 border-b border-border/60 pb-10 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.65, delay: index * 0.08 }}
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs uppercase tracking-[0.28em] text-text-muted">
                            {activeGroup.label.slice(0, 3).toUpperCase()}.{(index + 1).toString().padStart(2, '0')}
                          </span>
                          <span className="h-px flex-1 bg-border/80" />
                        </div>

                        <h3 className="mt-5 max-w-2xl font-serif text-3xl leading-tight text-text-primary md:text-[2.2rem]">
                          {template.title}
                        </h3>
                        <p className="mt-4 max-w-2xl font-sans text-base leading-8 text-text-secondary md:text-lg">
                          {getTemplateNarrative(template)}
                        </p>

                        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                          <span className="font-sans text-sm text-text-secondary">
                            Author: <span className="text-text-primary">{template.creator?.fullName || 'LexSync team'}</span>
                          </span>
                          <span className="font-sans text-sm text-text-secondary">
                            {template.clauseCount || 0} clauses
                          </span>
                          <span className="font-sans text-sm text-text-secondary">
                            Category: <span className="text-text-primary">{activeGroup.label}</span>
                          </span>
                        </div>

                        <button
                          onClick={() => handleUse(template.id, template.title)}
                          disabled={using === template.id}
                          className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-sans text-sm font-medium text-white shadow-sm hover:bg-primary-hover disabled:opacity-60"
                        >
                          {using === template.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                          Use template
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="relative">
                        <div
                          className={`template-sheet relative overflow-hidden rounded-[30px] border border-border/80 bg-white/85 shadow-[0_24px_70px_rgba(26,58,42,0.10)] ${
                            index % 2 === 0 ? 'lg:-rotate-[2deg]' : 'lg:rotate-[2deg]'
                          }`}
                        >
                          <div className="template-sheet-lines absolute inset-0 opacity-75" />

                          <div className="relative p-6">
                            <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
                              <div>
                                <p className="font-mono text-2xs uppercase tracking-[0.28em] text-text-muted">{activeGroup.label}</p>
                                <h4 className="mt-2 font-serif text-xl font-semibold text-text-primary line-clamp-2">
                                  {template.title}
                                </h4>
                              </div>
                              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                                <FileText className="h-4 w-4" />
                              </div>
                            </div>

                            <div className="mt-5 space-y-4">
                              {[0, 1, 2, 3].map((line) => (
                                <div key={line} className="space-y-2">
                                  <div
                                    className="h-1.5 rounded-full bg-primary/15"
                                    style={{ width: `${90 - line * 11}%` }}
                                  />
                                  <div
                                    className="h-1.5 rounded-full bg-secondary/30"
                                    style={{ width: `${74 - line * 9}%` }}
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                              {[
                                `${template.clauseCount || 0} clauses`,
                                'Version ready',
                                'Negotiation scaffold',
                              ].map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full border border-border/70 bg-bg/80 px-3 py-1 font-mono text-2xs uppercase tracking-[0.18em] text-text-secondary"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
