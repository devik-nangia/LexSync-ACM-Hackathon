import { TemplateClause, html } from './shared';

export const independentContractorClauses: TemplateClause[] = [
  {
    title: 'Services',
    content: html(
      'Contractor shall perform the services described in each statement of work, proposal, or work order accepted by the Parties (collectively, the "Services"). Contractor shall determine the method, details, and means of performing the Services, provided that the Services and all deliverables shall conform to the specifications, deadlines, and standards expressly set forth in the applicable work order.',
      'Contractor shall supply all tools, equipment, and materials necessary to perform the Services unless the Parties expressly agree otherwise in writing.'
    ),
  },
  {
    title: 'Term',
    content: html(
      'This Agreement shall commence on the Effective Date and shall continue until terminated in accordance with this Agreement. Each accepted work order shall remain in effect until the Services described therein are completed and accepted, unless earlier terminated in accordance with its terms or this Agreement.',
      'The Parties may engage in multiple work orders under this Agreement, each of which shall be deemed part of this Agreement.'
    ),
  },
  {
    title: 'Deliverables and Acceptance',
    content: html(
      'Contractor shall deliver the work product identified in the applicable work order in the form and by the deadlines stated therein. Client shall have ten (10) business days after delivery to review the deliverables and either accept them or provide a written statement describing any material nonconformity with the agreed specifications.',
      'If Client timely rejects a deliverable for material nonconformity, Contractor shall use commercially reasonable efforts to correct the nonconformity and resubmit the deliverable for further review.'
    ),
  },
  {
    title: 'Fees',
    content: html(
      'In consideration of the Services, Client shall pay Contractor the fees specified in the applicable work order, whether on a fixed-fee, milestone, hourly, or retainer basis. Contractor shall invoice Client in accordance with the payment schedule set forth in the work order, and Client shall pay all undisputed amounts within fifteen (15) days after receipt of invoice unless a different period is specified in the work order.',
      'Late payments may accrue interest at the lesser of one percent (1.0%) per month or the maximum rate permitted by law.'
    ),
  },
  {
    title: 'Expenses',
    content: html(
      'Client shall reimburse Contractor only for reasonable out-of-pocket expenses expressly approved by Client in writing in advance and supported by customary documentation. Unless otherwise stated in a work order, all ordinary business expenses of Contractor are included in the agreed fees.',
      'Contractor shall use commercially reasonable efforts to minimize reimbursable expenses and to comply with any travel or expense policy provided by Client in advance.'
    ),
  },
  {
    title: 'Independent Contractor Relationship',
    content: html(
      'Contractor is and shall remain an independent contractor and is not an employee, partner, agent, joint venturer, or legal representative of Client. Contractor shall have no authority to bind Client to any contract or obligation and shall not represent otherwise to any third party.',
      'Nothing in this Agreement shall be construed to create an exclusive relationship, and Contractor may provide services to other clients, provided that doing so does not conflict with Contractor\'s obligations under this Agreement.'
    ),
  },
  {
    title: 'Taxes and Withholdings',
    content: html(
      'Contractor shall be solely responsible for all federal, state, local, and foreign taxes, duties, withholdings, social contributions, and similar assessments arising from the compensation paid to Contractor under this Agreement. Client shall have no responsibility to withhold or remit payroll taxes or provide employee benefits to Contractor or any of Contractor\'s personnel unless required by law.',
      'If any taxing authority determines that Client must withhold amounts from payments otherwise due to Contractor, Client may do so and shall provide reasonable documentation of such withholding.'
    ),
  },
  {
    title: 'Client Materials and Cooperation',
    content: html(
      'Client shall provide Contractor with timely access to information, personnel, systems, approvals, and materials reasonably necessary for Contractor to perform the Services. Contractor shall be entitled to rely on the accuracy and completeness of information supplied by Client unless Contractor knows such information to be materially inaccurate.',
      'Any delay caused by Client\'s failure to provide required cooperation shall equitably extend the applicable schedule.'
    ),
  },
  {
    title: 'Intellectual Property Assignment',
    content: html(
      'Upon Client\'s full payment of all amounts due for the applicable work order, Contractor hereby assigns to Client all right, title, and interest in and to the final deliverables specifically created for Client under such work order, excluding Contractor\'s pre-existing materials, tools, templates, libraries, know-how, and other background technology.',
      'To the extent any background technology is incorporated into a deliverable, Contractor grants Client a perpetual, non-exclusive, worldwide, royalty-free license to use such background technology solely as embedded in the deliverable for Client\'s internal business purposes.'
    ),
  },
  {
    title: 'Portfolio Rights',
    content: html(
      'Unless otherwise prohibited in a work order or by Client\'s written notice, Contractor may identify Client as a customer and display non-confidential portions of the final deliverables in Contractor\'s portfolio, website, or credentials solely for marketing purposes after the deliverables have been publicly launched or otherwise released by Client.',
      'Contractor shall promptly comply with any reasonable request by Client to remove such references where continued display would materially harm Client\'s legitimate business interests.'
    ),
  },
  {
    title: 'Confidentiality',
    content: html(
      'Contractor shall hold in strict confidence all non-public information received from Client and shall use such information solely as necessary to perform the Services. Contractor shall not disclose Client Confidential Information to any person except to those subcontractors or advisers who have a need to know and who are bound by confidentiality obligations at least as protective as those contained herein.',
      'Upon termination or Client\'s request, Contractor shall promptly return or destroy Client Confidential Information, subject to routine backup retention and legal compliance obligations.'
    ),
  },
  {
    title: 'Representations and Warranties',
    content: html(
      'Contractor represents and warrants that: (a) the Services shall be performed in a professional and workmanlike manner; (b) the deliverables shall materially conform to the specifications set forth in the applicable work order for a period of thirty (30) days after acceptance; and (c) Contractor has the full right to enter into this Agreement and grant the rights granted herein.',
      'Contractor shall, as Client\'s exclusive remedy for breach of the foregoing warranty, re-perform the nonconforming Services or repair or replace the nonconforming deliverables within a reasonable time after notice.'
    ),
  },
  {
    title: 'Indemnification',
    content: html(
      'Contractor shall defend, indemnify, and hold harmless Client and its officers, directors, employees, and agents from and against any third-party claim arising from: (a) bodily injury, death, or tangible property damage caused by Contractor\'s negligence or willful misconduct; (b) Contractor\'s breach of confidentiality; or (c) any allegation that the deliverables, excluding Client materials or instructions, infringe or misappropriate a third party\'s intellectual property rights.',
      'Client shall promptly notify Contractor of any indemnified claim and permit Contractor to control the defense and settlement, subject to Client\'s right to participate with counsel at its own expense.'
    ),
  },
  {
    title: 'Termination',
    content: html(
      'Either Party may terminate this Agreement or any work order for convenience upon fourteen (14) days\' prior written notice, provided that Client shall pay Contractor for all Services properly performed and approved expenses incurred through the effective date of termination. Either Party may terminate immediately for material breach by the other Party if such breach remains uncured for ten (10) days after written notice.',
      'Upon termination, Contractor shall cease work as directed by Client and shall deliver all completed and partially completed work for which Client has paid or is obligated to pay under this Agreement.'
    ),
  },
  {
    title: 'General Provisions',
    content: html(
      'This Agreement shall be governed by the laws of the State of California, without regard to its conflict of laws principles. The Parties consent to the exclusive jurisdiction of the state and federal courts located in San Francisco County, California, for any dispute arising under this Agreement unless the applicable work order specifies binding arbitration.',
      'This Agreement constitutes the entire understanding between the Parties regarding the subject matter hereof, supersedes prior discussions on that subject, and may be amended only by a written document signed by both Parties.'
    ),
  },
];
