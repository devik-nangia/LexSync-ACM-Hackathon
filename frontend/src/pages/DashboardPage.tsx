import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { FileText, AlertTriangle, Plus, ArrowRight, Library, GitMerge } from 'lucide-react'
import { contractService } from '../services/services'
import { useAuthStore } from '../stores/authStore'
import { useConflictStore } from '../stores/conflictStore'

type ContractItem = {
  id: string
  title: string
  status: string
  updated_at: string
  parties?: any[]
  description?: string
}

type AttentionItem = {
  title: string
  value?: string | number
  detail: string
  to: string
  icon: any
  tone: string
}

export function DashboardPage() {
  const { user } = useAuthStore()
  const { openConflictCount } = useConflictStore()
  const shouldReduceMotion = useReducedMotion()

  const { data: contractsData, isLoading } = useQuery({
    queryKey: ['contracts'],
    queryFn: () => contractService.list(),
  })

  const contracts: ContractItem[] = contractsData?.data || []
  const activeContracts = contracts.filter((contract) => contract.status !== 'archived')
  const sortedContracts = [...activeContracts].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  )

  const stats = {
    total: activeContracts.length,
    inNegotiation: activeContracts.filter((contract) => contract.status === 'in_negotiation').length,
    signed: activeContracts.filter((contract) => contract.status === 'signed').length,
    draft: activeContracts.filter((contract) => contract.status === 'draft').length,
  }

  const attentionItems: AttentionItem[] = [
    {
      title: 'Conflicts to resolve',
      value: openConflictCount,
      detail: openConflictCount > 0 ? 'Review merge disputes before they stall the thread.' : 'No merge conflicts are blocking work right now.',
      to: '/contracts',
      icon: GitMerge,
      tone: openConflictCount > 0 ? 'text-conflict' : 'text-text-secondary',
    },
    {
      title: 'Drafts ready to open',
      value: stats.draft,
      detail: stats.draft > 0 ? 'Push inactive drafts into negotiation when you are ready.' : 'No dormant drafts at the moment.',
      to: '/contracts',
      icon: FileText,
      tone: 'text-primary',
    },
    {
      title: 'Template shortcuts',
      detail: 'Start from the library instead of rebuilding standard language.',
      to: '/templates',
      icon: Library,
      tone: 'text-text-secondary',
    },
  ] as const

  return (
    <div className="dashboard-shell relative min-h-full overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="dashboard-grid" />
        <div className="dashboard-orb dashboard-orb-1" />
        <div className="dashboard-orb dashboard-orb-2" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">
        <div className="mb-8 flex flex-col gap-5 border-b border-border/70 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary/70">Workspace pulse</p>
            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-text-primary md:text-4xl">
              Good day, {user?.full_name?.split(' ')[0]}
            </h1>
            <p className="mt-2 max-w-2xl font-sans text-sm leading-7 text-text-secondary md:text-base">
              A focused view of what is active, what is blocked, and where to pick work back up.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/contracts/new"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 font-sans text-sm font-medium text-white shadow-sm hover:bg-primary-hover"
            >
              <Plus className="h-4 w-4" />
              New contract
            </Link>
            <Link
              to="/templates"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border/70 bg-white/80 px-5 py-3 font-sans text-sm font-medium text-text-primary backdrop-blur-sm hover:bg-white"
            >
              <Library className="h-4 w-4" />
              Browse templates
            </Link>
          </div>
        </div>
        <section className="grid gap-8 xl:grid-cols-[minmax(0,1.1fr)_340px]">
          <div>
            {isLoading ? (
              <div className="dashboard-panel space-y-6 rounded-[32px] border border-border/70 bg-white/76 p-6 shadow-sm backdrop-blur-md md:p-8">
                <div className="h-3 w-28 animate-pulse rounded-full bg-border/50" />
                <div className="h-4 w-full animate-pulse rounded-full bg-border/40" />
                <div className="h-4 w-5/6 animate-pulse rounded-full bg-border/40" />
                {[1, 2, 3].map((item) => (
                  <div key={item} className="h-24 animate-pulse rounded-[24px] bg-border/35" />
                ))}
              </div>
            ) : sortedContracts.length > 0 ? (
              <motion.section
                className="dashboard-panel relative overflow-hidden rounded-[32px] border border-border/70 bg-white/78 p-6 shadow-sm backdrop-blur-md md:p-8"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65 }}
              >
                <div className="dashboard-panel-lines absolute inset-0 opacity-75" />

                <div className="relative">
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <p className="font-sans text-sm font-medium text-text-primary">Recent threads</p>
                    <Link to="/contracts" className="font-sans text-sm text-primary hover:underline">
                      View all
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {sortedContracts.slice(0, 5).map((contract) => (
                      <Link
                        key={contract.id}
                        to={`/contracts/${contract.id}`}
                        className="flex items-center justify-between gap-4 rounded-[22px] border border-border/70 bg-white/74 px-4 py-3 hover:border-primary/25 hover:bg-white"
                      >
                        <div>
                          <p className="font-sans text-sm font-medium text-text-primary">{contract.title}</p>
                          <p className="mt-1 font-sans text-xs text-text-muted">
                            {contract.parties?.length || 0} parties • {formatDate(contract.updated_at)}
                          </p>
                        </div>
                        <StatusBadge status={contract.status} />
                      </Link>
                    ))}
                  </div>
                </div>
              </motion.section>
            ) : (
              <div className="dashboard-panel rounded-[32px] border border-border/70 bg-white/78 px-8 py-16 text-center shadow-sm backdrop-blur-md">
                <FileText className="mx-auto h-10 w-10 text-text-muted" />
                <p className="mt-4 font-serif text-2xl text-text-primary">No contracts yet.</p>
                <p className="mx-auto mt-3 max-w-xl font-sans text-base leading-7 text-text-secondary">
                  Start the workspace with a new matter or use a template to get the first structure in place.
                </p>
                <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    to="/contracts/new"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-sans text-sm font-medium text-white shadow-sm hover:bg-primary-hover"
                  >
                    <Plus className="h-4 w-4" />
                    New contract
                  </Link>
                  <Link
                    to="/templates"
                    className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-white/84 px-5 py-3 font-sans text-sm font-medium text-text-primary hover:bg-white"
                  >
                    <Library className="h-4 w-4" />
                    Browse templates
                  </Link>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-[30px] border border-border/70 bg-white/78 p-5 shadow-sm backdrop-blur-md">
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-text-muted">Attention queue</p>
              <div className="mt-5 space-y-3">
                {attentionItems.map(({ title, value, detail, to, icon: Icon, tone }) => (
                  <Link
                    key={title}
                    to={to}
                    className="block rounded-[24px] border border-border/70 bg-white/80 p-4 hover:border-primary/25 hover:bg-white"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-sans text-sm font-medium text-text-primary">{title}</p>
                        <p className="mt-2 font-sans text-sm leading-6 text-text-secondary">{detail}</p>
                      </div>
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-bg ${tone}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    {value !== undefined && (
                      <p className="mt-4 font-serif text-2xl font-semibold text-text-primary">{value}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: 'bg-border text-text-secondary',
    in_negotiation: 'bg-offline/10 text-offline',
    pending_signature: 'bg-primary/10 text-primary',
    signed: 'bg-resolved/10 text-resolved',
    archived: 'bg-border text-text-muted',
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 font-sans text-xs font-medium capitalize ${map[status] || 'bg-border text-text-secondary'}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently updated' : date.toLocaleDateString()
}
