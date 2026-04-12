import { TemplateClause, html } from './shared';

export const mutualNdaClauses: TemplateClause[] = [
  {
    title: 'Purpose',
    content: html(
      'This Agreement governs the disclosure of non-public information by either Party to the other in connection with evaluating or pursuing a prospective commercial relationship, strategic transaction, pilot program, or other lawful business purpose agreed by the Parties in writing (the "Purpose"). The Receiving Party shall use Confidential Information solely for the Purpose and for no competing, adverse, or personal use.',
      'Nothing in this Agreement obligates either Party to enter into any further transaction or relationship, and all discussions remain subject to separate definitive agreements executed by authorized representatives of both Parties.'
    ),
  },
  {
    title: 'Definition of Confidential Information',
    content: html(
      'For purposes of this Agreement, "Confidential Information" means all non-public information disclosed by or on behalf of a Party, whether in written, oral, visual, electronic, or other form, including trade secrets, source code, financial information, pricing, customer data, business plans, product roadmaps, technical specifications, and the existence and status of discussions between the Parties.',
      'Confidential Information shall include summaries, notes, analyses, compilations, and other materials prepared by the Receiving Party that contain, reflect, or are derived from such information.'
    ),
  },
  {
    title: 'Exclusions',
    content: html(
      'Confidential Information does not include information that the Receiving Party can demonstrate by contemporaneous written records: (a) is or becomes publicly available through no breach of this Agreement; (b) was lawfully known to the Receiving Party without restriction before disclosure; (c) is lawfully received from a third party without a duty of confidentiality; or (d) is independently developed without use of or reference to the Disclosing Party\'s Confidential Information.',
      'The burden of proving any exclusion shall rest with the Receiving Party.'
    ),
  },
  {
    title: 'Permitted Use and Restrictions',
    content: html(
      'The Receiving Party shall use the Confidential Information solely for the Purpose and shall not copy, reverse engineer, disassemble, decompile, commercially exploit, or otherwise use the Confidential Information except as strictly necessary to evaluate or perform the Purpose.',
      'The Receiving Party shall not disclose Confidential Information to any person except as expressly permitted under this Agreement and shall remain liable for any breach by its Representatives.'
    ),
  },
  {
    title: 'Standard of Care',
    content: html(
      'The Receiving Party shall protect the Confidential Information using at least the same degree of care it uses to protect its own information of a similar nature, but in no event less than a commercially reasonable standard of care.',
      'Such measures shall include administrative, technical, and physical safeguards designed to prevent unauthorized access, use, disclosure, alteration, or loss.'
    ),
  },
  {
    title: 'Authorized Representatives',
    content: html(
      'The Receiving Party may disclose Confidential Information only to its directors, officers, employees, professional advisers, financing sources, and prospective financing sources who have a bona fide need to know such information for the Purpose and who are bound by confidentiality obligations no less protective than those contained herein.',
      'Before any disclosure, the Receiving Party shall instruct such Representatives regarding the confidential nature of the information and the restrictions imposed by this Agreement.'
    ),
  },
  {
    title: 'Compelled Disclosure',
    content: html(
      'If the Receiving Party is required by law, regulation, subpoena, court order, or governmental process to disclose any Confidential Information, the Receiving Party shall, to the extent legally permitted, promptly notify the Disclosing Party in writing so that the Disclosing Party may seek a protective order or other appropriate remedy.',
      'The Receiving Party shall disclose only that portion of the Confidential Information that it is legally required to disclose and shall use commercially reasonable efforts to secure confidential treatment for the disclosed material.'
    ),
  },
  {
    title: 'Return or Destruction of Materials',
    content: html(
      'Upon the Disclosing Party\'s written request, or upon termination of discussions between the Parties, the Receiving Party shall promptly return or destroy all tangible and electronic materials containing Confidential Information, including copies, excerpts, and derivatives, and shall certify such return or destruction upon request.',
      'Notwithstanding the foregoing, the Receiving Party may retain one archival copy solely for legal compliance, internal recordkeeping, or backup purposes, provided that any retained copy remains subject to this Agreement.'
    ),
  },
  {
    title: 'Ownership and No License',
    content: html(
      'All Confidential Information shall remain the exclusive property of the Disclosing Party. No rights, title, licenses, or interests, whether express, implied, by estoppel, or otherwise, are granted to the Receiving Party under any patent, copyright, trade secret, trademark, or other intellectual property right except the limited right to use the Confidential Information for the Purpose.',
      'The Receiving Party shall not remove, alter, or obscure any proprietary notices contained in or on Confidential Information.'
    ),
  },
  {
    title: 'No Representation or Warranty',
    content: html(
      'All Confidential Information is provided "as is" and without any representation or warranty, express or implied, as to accuracy, completeness, merchantability, fitness for a particular purpose, non-infringement, or otherwise.',
      'Neither Party shall have any liability arising from the Receiving Party\'s use of Confidential Information, except as expressly provided in a separate definitive agreement.'
    ),
  },
  {
    title: 'Term and Survival',
    content: html(
      'This Agreement shall commence on the Effective Date and continue for a period of two (2) years unless earlier terminated by either Party upon written notice. The obligations of non-use and non-disclosure with respect to Confidential Information disclosed during the term shall survive for five (5) years following disclosure, except that trade secrets shall be protected for so long as they remain trade secrets under applicable law.',
      'Termination of this Agreement shall not relieve either Party of liability for any prior breach.'
    ),
  },
  {
    title: 'Equitable Relief',
    content: html(
      'The Parties acknowledge that unauthorized use or disclosure of Confidential Information may cause irreparable harm for which monetary damages would be an inadequate remedy. Accordingly, the Disclosing Party shall be entitled to seek injunctive relief, specific performance, or other equitable remedies, in addition to any other rights and remedies available at law or in equity, without the necessity of posting bond except to the extent required by applicable law.',
      'Such remedies shall be cumulative and not exclusive.'
    ),
  },
  {
    title: 'Non-Solicitation',
    content: html(
      'During the term of this Agreement and for twelve (12) months thereafter, neither Party shall knowingly solicit for employment any employee of the other Party who became known to it through the Purpose and who was materially involved in the discussions contemplated hereby, except pursuant to a general solicitation not directed specifically at such employee.',
      'This clause shall not restrict either Party from hiring any person who approaches such Party without prior solicitation.'
    ),
  },
  {
    title: 'Governing Law and Venue',
    content: html(
      'This Agreement shall be governed by and construed in accordance with the laws of the State of New York, without regard to conflicts of law principles. The Parties irrevocably submit to the exclusive jurisdiction of the state and federal courts located in New York County, New York, for any action arising out of or relating to this Agreement.',
      'Each Party waives any objection based on inconvenient forum or lack of personal jurisdiction.'
    ),
  },
  {
    title: 'Entire Agreement and Amendments',
    content: html(
      'This Agreement constitutes the entire agreement between the Parties with respect to its subject matter and supersedes all prior or contemporaneous discussions, understandings, and agreements relating thereto. Any amendment, modification, waiver, or discharge of this Agreement must be in writing and signed by authorized representatives of both Parties.',
      'If any provision of this Agreement is held unenforceable, the remaining provisions shall remain in full force and effect and shall be construed to give maximum lawful effect to the Parties\' original intent.'
    ),
  },
];
