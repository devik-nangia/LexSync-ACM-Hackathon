import { TemplateClause, html } from './shared';

export const commercialLeaseClauses: TemplateClause[] = [
  {
    title: 'Premises',
    content: html(
      'Landlord hereby leases to Tenant, and Tenant hereby leases from Landlord, the premises identified in the lease summary, together with the non-exclusive right to use the common areas of the building and project in common with others entitled thereto (the "Premises"). The Premises are accepted in their existing condition, except as otherwise expressly provided in this Agreement or in any agreed work letter.',
      'Any measurements of rentable or usable area stated herein are deemed conclusively agreed for purposes of this Lease unless otherwise expressly adjusted by written amendment.'
    ),
  },
  {
    title: 'Lease Term',
    content: html(
      'The term of this Lease shall commence on the Commencement Date stated in the lease summary and shall continue for the period specified therein, unless earlier terminated in accordance with this Lease. If the Premises are not delivered on the anticipated Commencement Date, Landlord shall not be subject to liability therefor, but rent shall not commence until delivery occurs, subject to any rent abatement expressly stated herein.',
      'Tenant\'s taking possession of the Premises shall be deemed conclusive evidence that the Premises were delivered in the condition required by this Lease.'
    ),
  },
  {
    title: 'Base Rent',
    content: html(
      'Tenant shall pay to Landlord the monthly base rent set forth in the lease summary, in advance on the first day of each calendar month during the Term, without offset, deduction, prior demand, or abatement except as expressly provided in this Lease. Rent shall be paid to the address or account designated by Landlord in writing.',
      'If the Term commences on a day other than the first day of a calendar month, the first monthly installment of base rent shall be prorated accordingly.'
    ),
  },
  {
    title: 'Security Deposit',
    content: html(
      'Upon execution of this Lease, Tenant shall deposit with Landlord the security deposit stated in the lease summary as security for Tenant\'s faithful performance of all obligations under this Lease. Landlord may apply all or any portion of the security deposit to cure any default by Tenant, including unpaid rent, repair costs, or other sums due under this Lease.',
      'If Landlord applies any portion of the security deposit, Tenant shall restore the amount so applied within ten (10) days after written demand.'
    ),
  },
  {
    title: 'Permitted Use',
    content: html(
      'Tenant shall use the Premises solely for the permitted use described in the lease summary and for no other purpose without Landlord\'s prior written consent. Tenant shall not use or permit the Premises to be used in any manner that is unlawful, creates waste, nuisance, or unreasonable annoyance, increases insurance premiums, or violates any exclusive use right granted by Landlord to another tenant.',
      'Tenant shall comply with all recorded covenants, rules, and regulations applicable to the building or project.'
    ),
  },
  {
    title: 'Utilities and Services',
    content: html(
      'Tenant shall pay directly for all utilities separately metered to the Premises and shall reimburse Landlord for any utilities or services furnished by Landlord to the Premises that are not separately metered. Landlord shall have no liability for interruption of utilities or services caused by repairs, improvements, labor disputes, governmental restrictions, accidents, acts of God, or causes beyond Landlord\'s reasonable control.',
      'No such interruption shall constitute an eviction or entitle Tenant to termination or rent abatement except as expressly required by applicable law.'
    ),
  },
  {
    title: 'Maintenance and Repairs',
    content: html(
      'Tenant shall, at its sole cost, maintain the Premises and all non-structural portions thereof, including interior walls, floor coverings, doors, fixtures, equipment, and all systems serving exclusively the Premises, in good order, condition, and repair. Landlord shall maintain the structural components of the building, exterior walls, roof, foundation, and common areas, subject to reimbursement through operating expenses if provided in the lease summary.',
      'Tenant shall promptly notify Landlord of any condition requiring Landlord\'s repair.'
    ),
  },
  {
    title: 'Alterations',
    content: html(
      'Tenant shall not make any alterations, additions, improvements, or utility installations in, on, or about the Premises without Landlord\'s prior written consent, which shall not be unreasonably withheld for non-structural alterations. All approved work shall be performed in a good and workmanlike manner, in compliance with law, and by contractors reasonably approved by Landlord.',
      'Unless Landlord otherwise elects in writing, all alterations shall become Landlord\'s property upon installation, except for Tenant\'s movable trade fixtures and personal property.'
    ),
  },
  {
    title: 'Compliance with Laws',
    content: html(
      'Tenant shall, at Tenant\'s sole cost, comply with all present and future laws, ordinances, regulations, orders, and requirements of governmental authorities applicable to Tenant\'s use or occupancy of the Premises and to any alterations made by or for Tenant. Tenant shall not cause or permit any hazardous substances to be used, generated, stored, released, or disposed of at the Premises except in strict compliance with applicable environmental laws and ordinary office use quantities.',
      'Tenant shall indemnify Landlord against any environmental claim or remediation cost arising from Tenant\'s breach of this clause.'
    ),
  },
  {
    title: 'Insurance and Indemnity',
    content: html(
      'Tenant shall maintain throughout the Term commercial general liability insurance, property insurance covering Tenant\'s personal property and leasehold improvements, workers\' compensation insurance as required by law, and such other insurance as Landlord may reasonably require, all in commercially reasonable amounts. Policies of liability insurance shall name Landlord and any mortgagee designated by Landlord as additional insureds.',
      'Tenant shall indemnify, defend, and hold harmless Landlord from and against claims arising from Tenant\'s use of the Premises, the conduct of Tenant\'s business, or any breach of this Lease, except to the extent caused by the gross negligence or willful misconduct of Landlord.'
    ),
  },
  {
    title: 'Casualty and Condemnation',
    content: html(
      'If the Premises or building are damaged by fire or other casualty, Landlord shall repair the damage to the extent insurance proceeds are available, unless Landlord elects to terminate this Lease because the damage is substantial, the repair period is commercially unreasonable, or the casualty occurs during the final twelve (12) months of the Term. Rent shall be abated proportionately during any period in which Tenant is unable to use the Premises as a result of such casualty, to the extent the casualty was not caused by Tenant.',
      'If all or a substantial portion of the Premises is taken by eminent domain, either Party may terminate this Lease upon written notice.'
    ),
  },
  {
    title: 'Assignment and Subletting',
    content: html(
      'Tenant shall not assign this Lease, sublet all or any portion of the Premises, grant any concession or license, or otherwise transfer any interest in this Lease or the Premises without Landlord\'s prior written consent, which shall not be unreasonably withheld, conditioned, or delayed. Any change of control of Tenant shall be deemed an assignment requiring consent unless expressly excluded by this Lease.',
      'No approved transfer shall release Tenant from any obligation under this Lease, and Tenant shall remain jointly and severally liable with any transferee.'
    ),
  },
  {
    title: 'Events of Default and Remedies',
    content: html(
      'Each of the following shall constitute a default by Tenant: (a) failure to pay rent or any other sum due under this Lease within five (5) days after written notice; (b) failure to perform any non-monetary obligation within thirty (30) days after written notice, provided that if such breach cannot reasonably be cured within such period, Tenant shall not be in default so long as Tenant promptly commences and diligently prosecutes such cure; or (c) abandonment, insolvency, or assignment for the benefit of creditors.',
      'Upon default, Landlord may exercise any rights available at law or in equity, including termination of this Lease, recovery of damages, re-entry, reletting, and recovery of unpaid rent and other sums due.'
    ),
  },
  {
    title: 'Surrender and Holdover',
    content: html(
      'Upon expiration or earlier termination of this Lease, Tenant shall surrender the Premises broom-clean and in good condition, ordinary wear and tear and casualty not caused by Tenant excepted, and shall remove Tenant\'s personal property, cabling, and any alterations required by Landlord to be removed. Tenant shall repair any damage caused by such removal.',
      'If Tenant remains in possession after expiration or termination without Landlord\'s written consent, such occupancy shall constitute a month-to-month tenancy at one hundred fifty percent (150%) of the last monthly base rent, together with all additional rent and other obligations under this Lease.'
    ),
  },
  {
    title: 'General Provisions',
    content: html(
      'This Lease shall be governed by the laws of the state in which the Premises are located. Time is of the essence with respect to each obligation of Tenant under this Lease. This Lease contains the entire agreement between the Parties with respect to the leasing of the Premises and may be modified only by a written instrument signed by Landlord and Tenant.',
      'If any provision of this Lease is held invalid or unenforceable, the remainder of this Lease shall remain in full force and effect, and the invalid provision shall be construed to achieve its intended commercial purpose to the maximum extent permitted by law.'
    ),
  },
];
