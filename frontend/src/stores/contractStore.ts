import { create } from 'zustand'

interface Contract {
  id: string
  title: string
  description?: string
  status: string
  created_by: string
  created_at: string
  updated_at: string
  parties?: any[]
  clauses?: any[]
}

interface ContractState {
  contracts: Contract[]
  activeContract: Contract | null
  activeBranch: string
  setContracts: (contracts: Contract[]) => void
  setActiveContract: (contract: Contract | null) => void
  setActiveBranch: (branch: string) => void
  updateContract: (id: string, updates: Partial<Contract>) => void
}

export const useContractStore = create<ContractState>((set) => ({
  contracts: [],
  activeContract: null,
  activeBranch: '',
  setContracts: (contracts) => set({ contracts }),
  setActiveContract: (contract) => set({ activeContract: contract }),
  setActiveBranch: (branch) => set({ activeBranch: branch }),
  updateContract: (id, updates) =>
    set((state) => ({
      contracts: state.contracts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      activeContract:
        state.activeContract?.id === id
          ? { ...state.activeContract, ...updates }
          : state.activeContract,
    })),
}))
