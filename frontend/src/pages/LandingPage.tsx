import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Shield, GitMerge, Wifi, FileText, Sparkles, Lock } from 'lucide-react'

const proofPoints = [
  'Offline-first editing',
  'Semantic change analysis',
  'Hash-chained audit records',
] as const

const signalStrip = [
  'Clause-level history',
  'Merge-aware negotiation',
  'Intent-first diffing',
  'Obligation tracking',
  'Template reuse',
  'Tamper-evident logs',
] as const

const negotiationMoments = [
  {
    icon: Wifi,
    eyebrow: 'Stay in the room',
    title: 'Draft through the dead zones.',
    description:
      'Keep editing even when the connection disappears. LexSync preserves the working copy locally and syncs the moment the network comes back.',
    meta: 'Offline queue, reconnect sync, collision handling',
  },
  {
    icon: Sparkles,
    eyebrow: 'See the intent',
    title: 'Read the meaning, not just the markup.',
    description:
      'Semantic diff translates redlines into legal consequences so teams can spot liability shifts, deadline changes, and scope drift in plain language.',
    meta: 'Risk flags, obligation shifts, timeline impact',
  },
  {
    icon: GitMerge,
    eyebrow: 'Negotiate with structure',
    title: 'Branch, compare, merge, move on.',
    description:
      'Version history behaves like a serious collaboration tool instead of a pile of attachments. Parties can work in parallel without losing authorship.',
    meta: 'Per-party branches, compare views, guided merges',
  },
  {
    icon: Lock,
    eyebrow: 'Prove the sequence',
    title: 'Leave a trail that holds up later.',
    description:
      'Every event is chained into a tamper-evident record, giving legal teams a clean audit story for approvals, disputes, and internal review.',
    meta: 'SHA-256 chaining, verification, review-ready history',
  },
] as const

const clauseSnapshots = [
  {
    clause: 'Termination',
    copy: 'Notice period updated from 15 to 30 days.',
    accent: 'bg-secondary/20 text-primary',
  },
  {
    clause: 'Liability',
    copy: 'Cap narrowed to direct damages only.',
    accent: 'bg-primary/10 text-primary',
  },
  {
    clause: 'Payment',
    copy: 'Net terms extended, alert created for renewal.',
    accent: 'bg-resolved/10 text-resolved',
  },
] as const

export function LandingPage() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className="landing-shell min-h-screen overflow-hidden bg-bg text-text-primary">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="landing-grid" />
        <div className="landing-orb landing-orb-1" />
        <div className="landing-orb landing-orb-2" />
        <div className="landing-orb landing-orb-3" />
      </div>

      <header className="relative z-10 px-4 py-5 sm:px-6 md:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-border/70 bg-white/75 px-4 py-3 shadow-sm backdrop-blur-md md:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/10 bg-primary text-sm font-serif font-semibold text-white shadow-sm">
              L
            </div>
            <span className="font-serif text-xl font-semibold tracking-tight text-text-primary">LexSync</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/auth/login"
              className="rounded-full px-4 py-2 font-sans text-sm text-text-secondary hover:bg-primary/5 hover:text-text-primary"
            >
              Sign in
            </Link>
            <Link
              to="/auth/register"
              className="rounded-full bg-primary px-5 py-2.5 font-sans text-sm font-medium text-white shadow-sm hover:bg-primary-hover"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="px-4 pb-12 pt-10 sm:px-6 md:px-8 md:pb-16 md:pt-16">
          <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(320px,0.92fr)] lg:items-center">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="mb-5 font-mono text-xs uppercase tracking-[0.34em] text-primary/70">
                Built for negotiation, not document theater
              </p>
              <h1 className="max-w-4xl font-serif text-5xl leading-[0.95] tracking-tight text-text-primary sm:text-6xl lg:text-7xl">
                Every clause carries context.
                <span className="landing-kinetic-text mt-3 block">LexSync keeps it in motion.</span>
              </h1>
              <p className="mt-7 max-w-2xl font-sans text-lg leading-8 text-text-secondary md:text-xl">
                An offline-first contract workspace with version control, semantic diffing, and a verifiable audit trail,
                shaped for legal teams who actually negotiate line by line.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/auth/register"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-sans text-sm font-medium text-white shadow-sm hover:bg-primary-hover"
                >
                  Start negotiating <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/auth/login"
                  className="inline-flex items-center justify-center rounded-full border border-border bg-white/70 px-6 py-3.5 font-sans text-sm font-medium text-text-primary backdrop-blur-sm hover:bg-white"
                >
                  Sign in
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-border/70 pt-6">
                {proofPoints.map((point) => (
                  <div key={point} className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-secondary" />
                    <span className="font-sans text-sm text-text-secondary">{point}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              className="relative mx-auto w-full max-w-[470px]"
              initial={false}
              animate={
                shouldReduceMotion
                  ? { opacity: 1, x: 0, rotate: 0 }
                  : { opacity: 1, x: [0, 14, -10, 10, 0], rotate: [0, 1.2, -1, 0.8, 0] }
              }
              transition={{
                duration: shouldReduceMotion ? 0.01 : 11,
                ease: shouldReduceMotion ? [0.22, 1, 0.36, 1] : 'easeInOut',
                repeat: shouldReduceMotion ? 0 : Infinity,
              }}
            >
              <div className="absolute -left-8 top-16 hidden w-40 rounded-[28px] border border-border/60 bg-white/75 p-4 shadow-lg backdrop-blur-md md:block">
                <p className="font-mono text-2xs uppercase tracking-[0.28em] text-text-muted">Audit status</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-sans text-sm font-semibold text-text-primary">Chain intact</p>
                    <p className="font-sans text-xs text-text-secondary">214 events verified</p>
                  </div>
                </div>
              </div>

              <div className="landing-sheet relative overflow-hidden rounded-[32px] border border-border/80 bg-white/85 p-6 shadow-[0_28px_90px_rgba(26,58,42,0.10)] backdrop-blur-md sm:p-7">
                <div className="landing-paper-lines absolute inset-0 opacity-75" />

                <div className="relative flex items-start justify-between gap-4 border-b border-border/70 pb-5">
                  <div>
                    <p className="font-mono text-2xs uppercase tracking-[0.28em] text-text-muted">Live matter</p>
                    <h2 className="mt-2 font-serif text-2xl font-semibold text-text-primary">Master Services Agreement</h2>
                    <p className="mt-1 font-sans text-sm text-text-secondary">Versioned clause workspace for Acme x Northwind</p>
                  </div>
                  <div className="rounded-full border border-primary/15 bg-primary/5 px-3 py-1 font-mono text-2xs uppercase tracking-[0.24em] text-primary">
                    Synced
                  </div>
                </div>

                <div className="relative mt-6 space-y-4">
                  {clauseSnapshots.map(({ clause, copy, accent }, index) => (
                    <motion.div
                      key={clause}
                      className="flex items-start gap-4"
                      initial={false}
                      animate={shouldReduceMotion ? { y: 0 } : { y: [0, -2, 0] }}
                      transition={{ delay: index * 0.18, duration: 5.5, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' }}
                    >
                      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border/60 bg-white/90 shadow-sm">
                        <FileText className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-sans text-sm font-semibold text-text-primary">{clause}</p>
                          <span className={`rounded-full px-2.5 py-1 font-mono text-2xs uppercase tracking-[0.2em] ${accent}`}>
                            Updated
                          </span>
                        </div>
                        <p className="mt-2 font-sans text-sm leading-6 text-text-secondary">{copy}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <motion.div
                  className="relative mt-7 rounded-[26px] border border-border/70 bg-bg/85 p-5 backdrop-blur-sm"
                  initial={false}
                  animate={shouldReduceMotion ? { x: 0 } : { x: [0, -3, 0, 2, 0] }}
                  transition={{ duration: 8.5, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-mono text-2xs uppercase tracking-[0.28em] text-text-muted">Semantic diff</p>
                      <div className="mt-3 space-y-3 font-sans text-sm leading-6 text-text-primary">
                        <p>
                          Liability is capped at{' '}
                          <span className="whitespace-pre-wrap bg-red-100 text-red-800 line-through">all damages</span>{' '}
                          <span className="whitespace-pre-wrap bg-green-100 text-green-800">direct damages only</span>.
                        </p>
                        <p>
                          Renewal notice moved from{' '}
                          <span className="whitespace-pre-wrap bg-red-100 text-red-800 line-through">15 days</span>{' '}
                          to{' '}
                          <span className="whitespace-pre-wrap bg-green-100 text-green-800">30 days</span>.
                        </p>
                        <p>
                          Counterparty must now deliver{' '}
                          <span className="whitespace-pre-wrap bg-green-100 text-green-800">quarterly compliance reports</span>.
                        </p>
                      </div>
                    </div>
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                      <Sparkles className="h-5 w-5" />
                    </div>
                  </div>
                </motion.div>
              </div>

              <motion.div
                className="absolute -bottom-5 right-6 rounded-full border border-border/60 bg-white/80 px-4 py-2 font-mono text-2xs uppercase tracking-[0.28em] text-primary shadow-md backdrop-blur-md"
                initial={false}
                animate={shouldReduceMotion ? { scale: 1 } : { scale: [1, 1.04, 1] }}
                transition={{ duration: 4.5, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' }}
              >
                Diff, review, resolve
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section className="px-4 pb-10 sm:px-6 md:px-8">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-full border border-border/70 bg-white/65 py-3 shadow-sm backdrop-blur-md">
            <div className="landing-marquee">
              {[...signalStrip, ...signalStrip].map((item, index) => (
                <span key={`${item}-${index}`} className="landing-marquee-item">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 md:px-8 md:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-start">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.32em] text-primary/70">Feature flow</p>
                <h2 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-text-primary md:text-5xl">
                  The product should move like a negotiation, not a landing-page template.
                </h2>
              </div>
              <p className="max-w-2xl font-sans text-base leading-8 text-text-secondary md:text-lg">
                Instead of stacking capabilities into anonymous cards, LexSync now tells a sequence: stay productive, understand the change, keep the version history clean, and verify the record when the work is done.
              </p>
            </div>

            <div className="relative mt-16">
              <div className="absolute left-[19px] top-2 hidden h-[calc(100%-1rem)] w-px bg-gradient-to-b from-primary/50 via-secondary/60 to-primary/10 md:block" />
              <div className="space-y-14">
                {negotiationMoments.map(({ icon: Icon, eyebrow, title, description, meta }, index) => (
                  <motion.article
                    key={title}
                    className="grid gap-5 md:grid-cols-[40px_minmax(0,1fr)_260px] md:gap-8"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.65, delay: index * 0.08 }}
                  >
                    <div className="relative hidden md:block">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-white text-[11px] font-mono uppercase tracking-[0.2em] text-primary shadow-sm">
                        {(index + 1).toString().padStart(2, '0')}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                          <Icon className="h-5 w-5" />
                        </div>
                        <p className="font-mono text-xs uppercase tracking-[0.28em] text-text-muted">{eyebrow}</p>
                      </div>
                      <h3 className="mt-5 max-w-2xl font-serif text-3xl leading-tight text-text-primary md:text-[2.15rem]">
                        {title}
                      </h3>
                      <p className="mt-4 max-w-2xl font-sans text-base leading-8 text-text-secondary md:text-lg">
                        {description}
                      </p>
                    </div>

                    <div className="flex items-start md:pt-16">
                      <div className="inline-flex items-center gap-3 rounded-full border border-border/70 bg-white/80 px-4 py-2.5 font-sans text-sm text-text-secondary shadow-sm backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-secondary" />
                        <span>{meta}</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 px-4 py-10 sm:px-6 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 border-t border-border/70 pt-6 text-center md:flex-row md:items-center md:justify-between md:text-left">
          <p className="font-sans text-sm text-text-secondary">Negotiation software for teams who care about provenance.</p>
          <p className="font-mono text-2xs uppercase tracking-[0.28em] text-text-muted">(c) 2025 LexSync</p>
        </div>
      </footer>
    </div>
  )
}
