import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, X, ChevronDown, ChevronUp, Download, Monitor, Smartphone, Apple } from 'lucide-react'

export function InstallBanner() {
  const [isVisible, setIsVisible] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    // 1. Check if already running in standalone mode (PWA installed)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                        (window.navigator as any).standalone || 
                        document.referrer.includes('android-app://')

    // 2. Only show if not standalone and not dismissed this session
    if (!isStandalone && !isDismissed) {
      // Delay slightly for better UX
      const timer = setTimeout(() => setIsVisible(true), 2000)
      return () => clearTimeout(timer)
    }
  }, [isDismissed])

  if (!isVisible) return null

  const getPlatform = () => {
    const ua = navigator.userAgent.toLowerCase()
    if (ua.indexOf('iphone') > -1 || ua.indexOf('ipad') > -1) return 'ios'
    if (ua.indexOf('android') > -1) return 'android'
    return 'desktop'
  }

  const platform = getPlatform()

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="relative z-50 border-b border-offline/20 bg-offline/5 backdrop-blur-md"
        >
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-offline/20 text-offline">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <p className="font-sans text-sm font-medium text-text-primary">
                  Low connectivity? <span className="hidden sm:inline">For the best experience in court or remote areas, </span>
                  it is recommended to use the app version.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowInstructions(!showInstructions)}
                  className="inline-flex items-center gap-2 rounded-full bg-offline px-4 py-1.5 font-sans text-xs font-semibold text-white shadow-sm hover:bg-offline/90"
                >
                  <Download className="h-3 w-3" />
                  How to Install
                  {showInstructions ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
                <button
                  onClick={() => setIsVisible(false)}
                  className="rounded-full p-1 text-text-muted hover:bg-offline/10 hover:text-text-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showInstructions && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-4 grid gap-4 border-t border-offline/10 pt-4 sm:grid-cols-3"
                >
                  <InstructionCard
                    icon={Monitor}
                    title="Desktop (Chrome/Edge)"
                    active={platform === 'desktop'}
                    steps={[
                      'Look at the right side of the URL address bar',
                      'Click the "Install" icon (computer with arrow)',
                      'Click "Install" in the popup'
                    ]}
                  />
                  <InstructionCard
                    icon={Apple}
                    title="iOS (Safari)"
                    active={platform === 'ios'}
                    steps={[
                      'Tap the "Share" button at the bottom',
                      'Scroll down and tap "Add to Home Screen"',
                      'Tap "Add" in the top right corner'
                    ]}
                  />
                  <InstructionCard
                    icon={Smartphone}
                    title="Android (Chrome)"
                    active={platform === 'android'}
                    steps={[
                      'Tap the menu (three dots) at the top right',
                      'Select "Install app" or "Add to Home Screen"',
                      'Follow the on-screen prompts'
                    ]}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function InstructionCard({ icon: Icon, title, steps, active }: { icon: any, title: string, steps: string[], active: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${active ? 'border-offline/30 bg-white/60 shadow-sm' : 'border-border/50 bg-white/30'}`}>
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`h-4 w-4 ${active ? 'text-offline' : 'text-text-muted'}`} />
        <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-text-primary">{title}</h4>
        {active && <span className="ml-auto rounded-full bg-offline/10 px-2 py-0.5 text-[10px] font-bold text-offline">Your Device</span>}
      </div>
      <ol className="space-y-2">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-2 font-sans text-xs text-text-secondary leading-relaxed">
            <span className="font-mono font-bold text-offline">{i + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  )
}
