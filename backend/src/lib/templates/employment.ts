import { TemplateClause, html } from './shared';

export const employmentAgreementClauses: TemplateClause[] = [
  {
    title: 'Appointment and Duties',
    content: html(
      'The Company hereby employs Employee in the position stated in the offer summary or such other position as the Company may reasonably designate, and Employee accepts such employment on the terms set forth herein. Employee shall faithfully, diligently, and to the best of Employee\'s ability perform the duties assigned by the Company and shall devote substantially all working time and attention to the business of the Company.',
      'Employee shall comply with all lawful directions, policies, codes of conduct, and reporting structures established by the Company from time to time.'
    ),
  },
  {
    title: 'Commencement Date and At-Will Status',
    content: html(
      'Employment shall commence on the Effective Date and shall continue unless and until terminated in accordance with this Agreement. Unless otherwise prohibited by applicable law or superseded by an express written commitment signed by the Company\'s authorized officer, Employee\'s employment shall be at will, meaning either party may terminate the employment relationship at any time, with or without cause or prior notice.',
      'Nothing in this Agreement shall be construed as guaranteeing employment for any fixed term.'
    ),
  },
  {
    title: 'Base Salary',
    content: html(
      'The Company shall pay Employee a gross base salary at the annual rate set forth in the compensation schedule, payable in accordance with the Company\'s regular payroll practices and subject to all applicable tax withholdings and authorized deductions.',
      'The Company may review Employee\'s compensation periodically and may adjust such compensation in its discretion, subject to applicable law.'
    ),
  },
  {
    title: 'Bonus Opportunity',
    content: html(
      'Employee may be eligible to participate in any annual or periodic bonus plan maintained by the Company for similarly situated employees, subject to the terms of such plan as amended from time to time. Unless otherwise expressly stated in writing, any bonus shall be discretionary, shall not be deemed earned until actually paid, and shall require Employee to remain actively employed and in good standing through the applicable payment date.',
      'No prior bonus payment shall create any obligation to pay future bonuses.'
    ),
  },
  {
    title: 'Benefits',
    content: html(
      'During employment, Employee shall be eligible to participate in the employee benefit plans and programs generally made available by the Company to employees in a similar classification, including health, retirement, and welfare benefits, in each case subject to the terms, conditions, waiting periods, and eligibility requirements of the applicable plan documents.',
      'The Company reserves the right to amend, suspend, or terminate any benefit plan at any time to the extent permitted by law.'
    ),
  },
  {
    title: 'Business Expenses',
    content: html(
      'The Company shall reimburse Employee for reasonable and necessary business expenses incurred in the performance of Employee\'s duties, provided that such expenses are incurred in accordance with Company policy and are supported by timely submitted, adequate documentation.',
      'Any extraordinary or capital expenditure shall require prior written approval from Employee\'s manager or the Company\'s finance representative.'
    ),
  },
  {
    title: 'Work Schedule and Location',
    content: html(
      'Employee\'s normal work schedule, reporting location, and remote or hybrid arrangements shall be as designated by the Company from time to time based on business needs. Employee acknowledges that reasonable travel, attendance at meetings outside regular working hours, and temporary changes to work location may be required in connection with Employee\'s role.',
      'Employee shall remain responsible for maintaining a productive and secure work environment when authorized to work remotely.'
    ),
  },
  {
    title: 'Confidentiality',
    content: html(
      'During and after employment, Employee shall hold in strict confidence and shall not use, disclose, copy, or remove except for the benefit of the Company any confidential, proprietary, or trade secret information relating to the Company or its affiliates, clients, vendors, personnel, technology, finances, or business opportunities.',
      'Employee shall promptly notify the Company of any unauthorized access to or disclosure of Confidential Information and shall cooperate fully in mitigating any resulting harm.'
    ),
  },
  {
    title: 'Inventions and Work Product',
    content: html(
      'Employee hereby assigns to the Company all right, title, and interest in and to all inventions, discoveries, works of authorship, developments, improvements, processes, software, documentation, data, and other materials conceived, created, reduced to practice, or developed by Employee, alone or with others, in the course of employment or using Company resources, to the fullest extent permitted by law.',
      'Employee shall execute all documents and provide all assistance reasonably requested by the Company to evidence, perfect, register, or enforce the Company\'s rights in such work product.'
    ),
  },
  {
    title: 'Restrictive Covenants',
    content: html(
      'To the maximum extent permitted by applicable law, Employee shall not during employment, and for twelve (12) months thereafter, directly solicit for employment or engagement any employee, consultant, or key contractor of the Company with whom Employee had material contact during the last twelve (12) months of employment.',
      'Any covenant concerning competition or customer solicitation shall apply only to the extent enforceable under applicable law and shall be construed narrowly to protect the Company\'s legitimate business interests without imposing undue hardship on Employee.'
    ),
  },
  {
    title: 'Company Property',
    content: html(
      'All documents, files, records, equipment, access credentials, devices, keys, software, and other property furnished to Employee by the Company or created in connection with employment shall remain the exclusive property of the Company. Employee shall use such property solely for authorized business purposes and shall safeguard it against loss, misuse, damage, or unauthorized access.',
      'Upon request or upon termination of employment, Employee shall immediately return all Company Property and shall not retain any copies, extracts, or reproductions except as required by law.'
    ),
  },
  {
    title: 'Leave and Policy Compliance',
    content: html(
      'Employee shall be entitled to paid time off, holidays, leaves of absence, and accommodations only as provided by Company policy and applicable law. Employee shall accurately record time worked, comply with attendance requirements, and submit leave requests in accordance with established procedures except in emergencies.',
      'Employee acknowledges receipt of the employee handbook or equivalent policy materials and agrees that such policies may be revised by the Company from time to time.'
    ),
  },
  {
    title: 'Termination by the Company',
    content: html(
      'The Company may terminate Employee\'s employment at any time, with or without cause and with or without notice, subject to applicable law and any mandatory severance obligations. In the event of termination, Employee shall receive any earned but unpaid salary through the termination date and any vested benefits required by applicable law or plan documents.',
      'Grounds constituting cause may include dishonesty, gross misconduct, willful breach of duty, material violation of Company policy, unlawful harassment, conviction of a crime involving moral turpitude, or material breach of this Agreement.'
    ),
  },
  {
    title: 'Resignation and Post-Termination Cooperation',
    content: html(
      'Employee may resign at any time by providing the Company with at least thirty (30) days\' prior written notice, unless a shorter period is accepted by the Company. Following termination for any reason, Employee shall cooperate in an orderly transition of duties and shall reasonably assist the Company with matters relating to work performed during employment, including litigation, regulatory inquiries, and transfer of institutional knowledge.',
      'The Company shall reimburse Employee for reasonable out-of-pocket expenses incurred in providing such post-termination assistance, subject to prior approval.'
    ),
  },
  {
    title: 'General Provisions',
    content: html(
      'This Agreement shall be governed by the laws of the state in which Employee primarily performs services for the Company, without regard to conflict of laws principles, and any disputes shall be resolved in the courts or arbitral forum specified in the Company\'s dispute resolution policy or a separate arbitration agreement, if applicable.',
      'This Agreement constitutes the entire agreement between the parties concerning employment terms addressed herein and may be amended only by a written instrument signed by Employee and an authorized officer of the Company.'
    ),
  },
];
