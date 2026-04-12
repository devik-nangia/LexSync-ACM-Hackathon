import { TemplateClause, html } from './shared';

export const masterServicesAgreementClauses: TemplateClause[] = [
  {
    title: 'Engagement and Statements of Work',
    content: html(
      'Vendor shall provide the professional services described in one or more statements of work, order forms, or project schedules executed by the Parties from time to time (each, an "SOW"). Each SOW shall identify the applicable services, deliverables, timeline, fees, assumptions, dependencies, and acceptance criteria, and shall be incorporated into this Agreement by reference.',
      'In the event of a conflict between this Agreement and an SOW, the SOW shall control solely with respect to the specific subject matter addressed therein, unless the SOW expressly states otherwise.'
    ),
  },
  {
    title: 'Performance Standard',
    content: html(
      'Vendor shall perform the Services in a professional and workmanlike manner, using personnel with suitable skill, training, and experience, and in accordance with generally accepted industry standards. Vendor shall comply with all applicable laws, regulations, and Customer policies made available in writing that are reasonably necessary for Vendor\'s performance.',
      'Vendor shall promptly notify Customer of any matter that may materially delay performance, increase cost, or impair the quality of the Services or Deliverables.'
    ),
  },
  {
    title: 'Fees',
    content: html(
      'Customer shall pay Vendor the fees set forth in the applicable SOW. Unless otherwise expressly stated, fees are quoted in United States dollars and are exclusive of sales, use, value-added, withholding, or similar taxes, which shall be the responsibility of Customer other than taxes based on Vendor\'s net income, payroll, or property.',
      'Vendor shall have no right to increase fees during the term of an SOW except pursuant to a written amendment executed by both Parties.'
    ),
  },
  {
    title: 'Invoices and Payment',
    content: html(
      'Vendor shall invoice Customer in accordance with the billing schedule stated in the applicable SOW, and Customer shall pay undisputed amounts within thirty (30) days after receipt of a valid invoice. Each invoice shall reasonably detail the Services performed, milestones achieved, or reimbursable charges incurred during the billing period.',
      'Customer may withhold payment of any amount reasonably disputed in good faith, provided that Customer gives written notice of the dispute before the due date and cooperates promptly in resolving the matter.'
    ),
  },
  {
    title: 'Expenses and Taxes',
    content: html(
      'Customer shall reimburse Vendor only for reasonable, documented travel and out-of-pocket expenses expressly authorized in the applicable SOW or otherwise approved by Customer in writing in advance. Vendor shall comply with Customer\'s travel and expense policies if provided in advance.',
      'Vendor shall be solely responsible for all taxes, contributions, and statutory obligations arising from compensation paid by Vendor to its personnel and subcontractors.'
    ),
  },
  {
    title: 'Change Control',
    content: html(
      'Either Party may request changes to the scope, timing, deliverables, or assumptions of an SOW by submitting a written change request describing the requested revision and its anticipated impact. No requested change shall be binding unless the Parties execute a written change order setting forth any related adjustment to fees, schedules, responsibilities, or acceptance criteria.',
      'Vendor shall continue performing the Services in accordance with the then-current SOW unless and until a change order is fully executed.'
    ),
  },
  {
    title: 'Customer Responsibilities',
    content: html(
      'Customer shall timely provide Vendor with reasonable access to Customer personnel, systems, data, premises, equipment, and decisions necessary for Vendor to perform the Services. Customer acknowledges that Vendor\'s performance is dependent on the timely satisfaction of Customer dependencies and assumptions expressly identified in the applicable SOW.',
      'Vendor shall not be liable for delay or non-performance caused by Customer\'s failure to satisfy such dependencies.'
    ),
  },
  {
    title: 'Personnel and Subcontractors',
    content: html(
      'Vendor shall remain solely responsible for the supervision, direction, compensation, and control of its personnel and any approved subcontractors. Vendor may not subcontract any material portion of the Services without Customer\'s prior written consent, which shall not be unreasonably withheld, conditioned, or delayed.',
      'Vendor shall be fully liable for all acts, omissions, and breaches of its personnel and subcontractors as though such acts or omissions were Vendor\'s own.'
    ),
  },
  {
    title: 'Confidentiality',
    content: html(
      'Each Party shall protect the other Party\'s Confidential Information using at least reasonable care and shall use such information solely to perform or receive Services under this Agreement. Neither Party shall disclose Confidential Information except to those Representatives who have a need to know and who are bound by obligations of confidentiality at least as protective as those set forth herein.',
      'Upon termination or request, each Party shall return or destroy the other Party\'s Confidential Information, subject to customary archival and backup retention.'
    ),
  },
  {
    title: 'Data Security and Privacy',
    content: html(
      'To the extent Vendor processes Customer data, Vendor shall implement and maintain commercially reasonable administrative, physical, and technical safeguards designed to preserve the security, confidentiality, and integrity of such data and to protect against unauthorized access, acquisition, or disclosure. Vendor shall notify Customer without undue delay after becoming aware of any confirmed security incident materially affecting Customer data.',
      'Vendor shall process personal data only in accordance with Customer\'s documented instructions, applicable privacy laws, and any data processing addendum executed by the Parties.'
    ),
  },
  {
    title: 'Intellectual Property Rights',
    content: html(
      'As between the Parties, Customer retains all rights in Customer materials, data, trademarks, and pre-existing intellectual property. Vendor retains all rights in Vendor\'s pre-existing tools, methodologies, software, know-how, templates, and generic learnings developed independently of the Services.',
      'Unless otherwise stated in an SOW, upon full payment of all amounts due, Vendor hereby assigns to Customer all right, title, and interest in the deliverables specifically created for Customer under an SOW, excluding Vendor\'s background technology and general skills.'
    ),
  },
  {
    title: 'Warranties and Remedies',
    content: html(
      'Vendor warrants that for a period of ninety (90) days after delivery, the Services and deliverables will materially conform to the applicable SOW and will not knowingly contain malicious code. Customer\'s exclusive remedy, and Vendor\'s sole obligation, for breach of this warranty shall be for Vendor to re-perform the nonconforming Services or correct the nonconforming deliverables within a reasonable time.',
      'Except as expressly provided herein, Vendor disclaims all other warranties, whether express, implied, statutory, or otherwise, including implied warranties of merchantability, fitness for a particular purpose, and non-infringement.'
    ),
  },
  {
    title: 'Indemnification',
    content: html(
      'Vendor shall defend, indemnify, and hold harmless Customer and its affiliates, and their respective officers, directors, and employees, from and against any third-party claim alleging that the Services or deliverables, as provided by Vendor and used in accordance with this Agreement, infringe or misappropriate any intellectual property right, or arising from Vendor\'s gross negligence, willful misconduct, or violation of law.',
      'Customer shall promptly notify Vendor of any such claim, grant Vendor sole control of the defense and settlement, and provide reasonable cooperation at Vendor\'s expense. Customer shall not settle any claim that admits fault on Vendor\'s behalf without Vendor\'s prior written consent.'
    ),
  },
  {
    title: 'Limitation of Liability',
    content: html(
      'Except for liability arising from a Party\'s confidentiality breach, indemnification obligations, gross negligence, willful misconduct, fraud, or amounts owed by Customer, neither Party shall be liable to the other for any indirect, incidental, consequential, special, exemplary, or punitive damages, or for lost profits, revenue, goodwill, or business interruption, whether in contract, tort, or otherwise, even if advised of the possibility of such damages.',
      'Except for excluded liabilities, each Party\'s aggregate liability arising out of or related to this Agreement shall not exceed the total fees paid or payable by Customer under the applicable SOW giving rise to the claim during the twelve (12) months preceding the event giving rise to liability.'
    ),
  },
  {
    title: 'Term, Termination, and Governing Law',
    content: html(
      'This Agreement shall commence on the Effective Date and continue until terminated by either Party upon thirty (30) days\' prior written notice; provided that termination shall not affect any SOW then in progress unless the applicable SOW is also terminated in accordance with its terms. Either Party may terminate this Agreement or any SOW immediately upon written notice if the other Party materially breaches and fails to cure such breach within fifteen (15) days after written notice.',
      'This Agreement shall be governed by the laws of the State of Delaware, excluding its conflict of laws rules, and any dispute not resolved informally shall be brought exclusively in the state or federal courts located in Wilmington, Delaware.'
    ),
  },
];
