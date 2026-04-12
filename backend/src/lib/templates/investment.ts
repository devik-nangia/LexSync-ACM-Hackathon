import { TemplateClause, html } from './shared';

export const convertibleNoteClauses: TemplateClause[] = [
  {
    title: 'Issuance and Principal Amount',
    content: html(
      'For value received, the Company hereby promises to pay to the Holder the principal amount set forth on the signature page, together with accrued and unpaid interest thereon, subject to the terms of this Note. This Note is issued as an unsecured obligation of the Company and ranks pari passu with the Company\'s other unsecured indebtedness, except as otherwise required by law or expressly agreed in writing.',
      'The proceeds of this Note may be used by the Company for working capital and general corporate purposes.'
    ),
  },
  {
    title: 'Interest',
    content: html(
      'Interest shall accrue on the outstanding principal amount of this Note at the annual rate stated in the note schedule, computed on the basis of a 365-day year and the actual number of days elapsed. Accrued interest shall not be payable in cash prior to the Maturity Date except as expressly provided herein and shall convert with the outstanding principal when conversion occurs under this Note.',
      'No interest shall accrue after the principal and accrued interest have been paid or converted in full.'
    ),
  },
  {
    title: 'Maturity Date',
    content: html(
      'Unless earlier converted or repaid in accordance with this Note, all outstanding principal and accrued but unpaid interest shall become due and payable on the date that is twenty-four (24) months after the Effective Date (the "Maturity Date"). The Company may not extend the Maturity Date without the prior written consent of the Holder.',
      'If the Maturity Date occurs without a conversion event, the Holder may elect repayment in cash or such other treatment as the Parties may agree in writing.'
    ),
  },
  {
    title: 'Conversion Upon Qualified Financing',
    content: html(
      'Upon the closing of the Company\'s next bona fide equity financing in which the Company receives gross proceeds of at least the threshold amount specified in the financing schedule (a "Qualified Financing"), the outstanding principal and accrued but unpaid interest under this Note shall automatically convert into the securities issued in such Qualified Financing.',
      'The conversion price shall be the lower of: (a) the price per share paid by the new investors multiplied by the discount rate stated in the note schedule; or (b) the price per share implied by the valuation cap, in each case subject to customary adjustments for stock splits, recapitalizations, and similar events.'
    ),
  },
  {
    title: 'Conversion Upon Non-Qualified Financing',
    content: html(
      'If the Company completes an equity financing that does not constitute a Qualified Financing prior to the Maturity Date, the Holder may elect, in its sole discretion, either to convert the outstanding principal and accrued interest into the securities issued in such financing on the same economic terms described for a Qualified Financing or to leave this Note outstanding.',
      'The Holder\'s election shall be made by written notice delivered to the Company on or before the closing of such financing.'
    ),
  },
  {
    title: 'Change of Control',
    content: html(
      'If, prior to conversion or repayment in full, the Company consummates a merger, consolidation, sale of substantially all assets, or other transaction resulting in a change of control, the Holder shall be entitled, at its option, to receive immediately prior to such transaction either: (a) cash payment equal to the outstanding principal plus accrued interest; or (b) the amount payable if this Note were converted into shares immediately prior to the transaction at the conversion price determined by the valuation cap or discount, whichever is more favorable to the Holder.',
      'The Company shall provide the Holder with at least ten (10) days\' prior written notice of any proposed change of control.'
    ),
  },
  {
    title: 'Dissolution Event',
    content: html(
      'In the event of any voluntary or involuntary liquidation, dissolution, or winding up of the Company, the Holder shall be entitled to receive, prior and in preference to any distribution to holders of the Company\'s equity securities, an amount equal to the outstanding principal and accrued but unpaid interest under this Note.',
      'If the assets available for distribution are insufficient to satisfy all noteholders in full, such assets shall be distributed among noteholders ratably in proportion to the amounts then due.'
    ),
  },
  {
    title: 'Prepayment Restriction',
    content: html(
      'The Company may not prepay this Note, in whole or in part, without the Holder\'s prior written consent. Any unauthorized prepayment tender shall not discharge the Company\'s obligations under this Note unless accepted in writing by the Holder.',
      'The Parties acknowledge that the conversion rights granted herein are material and constitute a bargained-for component of the Holder\'s investment decision.'
    ),
  },
  {
    title: 'Most Favored Nation',
    content: html(
      'If, prior to the repayment or conversion of this Note, the Company issues any other convertible promissory note or similar instrument with economic terms materially more favorable to the investor than those contained herein, the Holder may elect to have this Note amended so that it is no less favorable than such later-issued instrument.',
      'The Company shall promptly provide the Holder with notice and a summary of the applicable terms of any such financing instrument.'
    ),
  },
  {
    title: 'Company Representations',
    content: html(
      'The Company represents and warrants that it is duly organized, validly existing, and in good standing under the laws of its jurisdiction of incorporation, has full corporate power and authority to execute and deliver this Note, and has taken all necessary corporate action to authorize the issuance of this Note.',
      'The execution, delivery, and performance of this Note by the Company do not violate its organizational documents, any material agreement binding upon it, or any applicable law, except where such violation would not reasonably be expected to have a material adverse effect.'
    ),
  },
  {
    title: 'Holder Representations',
    content: html(
      'The Holder represents that it is acquiring this Note, and any securities issuable upon conversion, for its own account for investment purposes only and not with a view to or for resale in violation of applicable securities laws. The Holder further acknowledges that such securities have not been registered under the Securities Act of 1933, as amended, or applicable state securities laws.',
      'The Holder has such knowledge and experience in financial and business matters as to be capable of evaluating the merits and risks of this investment.'
    ),
  },
  {
    title: 'Transfer Restrictions',
    content: html(
      'This Note may not be assigned, transferred, pledged, or otherwise disposed of by the Holder without the prior written consent of the Company, except to an affiliate, successor fund, or by operation of law, provided that the transferee agrees in writing to be bound by the terms of this Note.',
      'Any attempted transfer in violation of this clause shall be null and void.'
    ),
  },
  {
    title: 'Events of Default',
    content: html(
      'Each of the following shall constitute an Event of Default: (a) the Company fails to pay any amount due under this Note when due and such failure continues for ten (10) days after written notice; (b) the Company materially breaches this Note and fails to cure within fifteen (15) days after written notice; (c) the Company becomes insolvent, admits inability to pay debts as they become due, or becomes subject to bankruptcy or receivership proceedings not dismissed within sixty (60) days.',
      'Upon an Event of Default, the Holder may declare all outstanding principal and accrued interest immediately due and payable in cash.'
    ),
  },
  {
    title: 'Further Assurances',
    content: html(
      'The Company shall execute and deliver such additional documents and instruments and take such further actions as may be reasonably requested by the Holder to carry out the intent of this Note, including actions necessary to effect any conversion contemplated hereby.',
      'The Holder shall likewise execute documents reasonably necessary to document the issuance of equity securities upon conversion.'
    ),
  },
  {
    title: 'Governing Law and Miscellaneous',
    content: html(
      'This Note shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to conflict of laws principles. Any notice under this Note shall be in writing and shall be deemed given when personally delivered, sent by nationally recognized courier, or transmitted by electronic mail with confirmation of receipt to the addresses designated by the Parties.',
      'This Note constitutes the entire agreement between the Parties with respect to its subject matter and may be amended only by a written instrument signed by the Company and the Holder.'
    ),
  },
];
