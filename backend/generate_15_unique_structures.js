const fs = require('fs');
const path = require('path');

const contractData = {
  "Standard Commercial Lease Agreement": {
    phrases: ["Landlord", "Tenant", "Premises", "Base Rent", "Common Area Maintenance", "Security Deposit", "Zoning Regulations", "HVAC Operations"],
    topics: ["Premises Description", "Lease Term", "Rent Payments", "Security Deposit", "Permitted Use", "CAM Requirements", "Utilities", "Maintenance Obligations", "Insurance Liability", "Alterations & Build-outs", "Subletting Limitations", "Entry Rights", "Default Triggers", "Damage Liability", "Governing Law"]
  },
  "Mutual Non-Disclosure Agreement (NDA)": {
    phrases: ["Disclosing Party", "Receiving Party", "Confidential Information", "Trade Secrets", "API Logic", "Customer Lists", "Subpoena Responses", "Encryption Standards"],
    topics: ["Objective and Overview", "Definition of Confidentiality", "Exemptions and Exclusions", "Required Standard of Care", "Permitted Limited Disclosures", "Handling Subpoenas", "Term of Nondisclosure", "Return of Assets", "No Licensed Rights", "Non-Solicitation", "Irreparable Harm", "No Future Commitments", "Severability Clause", "Export Law Navigation", "Entire Agreement Verification"]
  },
  "Company Merger & Acquisition Protocol": {
    phrases: ["Target Company", "Acquirer", "Surviving Entity", "Vested Options", "Fiduciary Duty", "Merger Consideration", "Board Operations", "Escrow Logistics"],
    topics: ["Transaction Strategy", "Merger Consideration", "Treatment of Warrants", "Target Warranties", "Acquirer Warranties", "Pre-Closing Governance", "No-Shop Directive", "Fiduciary Exceptions", "Regulatory Actions", "Final Closing Conditions", "Termination Mechanics", "Liquidated Penalties", "Benefit Retention", "Tail Insurance Policies", "Public Press Regulations"]
  },
  "University Student Housing & Roommate Contract": {
    phrases: ["Primary Leaseholder", "Roommate", "Security Deposit", "Shared Utilities", "Common Room", "Quiet Hours", "House Guests", "Chore Rotations"],
    topics: ["Identifying Residents", "Rent Division Details", "Utility Split Mechanisms", "Deposit Liability Caps", "Bedroom Allocations", "Cleaning Schedule Commitments", "Quiet Hours Restrictions", "Visitation and Guest Limits", "Party Hosting Protocols", "Pantry Usage", "HVAC Climate Preferences", "External Door Security", "Substance Restrictions", "Conflict Resolution Pathways", "Early Move-out Handling"]
  },
  "Freelance Independent Contractor Agreement": {
    phrases: ["Issuing Client", "Retained Contractor", "Statement of Work", "Deliverable Assets", "Net-30 Invoice", "Intellectual Property Rights", "Project Milestones", "Confidential Workflows"],
    topics: ["Scope of Engagement", "Contractor Statutory Status", "Payment Formatting", "Self-Employment Taxes", "Logistical Independence", "Deadline Protocols", "Revisions Management", "Intellectual Property Exclusivity", "Client Data Protection", "Non-Exclusivity Right", "Workmanship Quality Warranty", "Mutual Indemnification Scope", "Cancellation Policy", "Governing Jurisdiction", "Total Encompassing Agreement"]
  },
  "Enterprise SaaS Vendor Agreement": {
    phrases: ["SaaS Provider", "Enterprise Customer", "Authorized Resellers", "SLA Obligations", "Cloud Data Payload", "Server Infrastructure", "GDPR Compliance Boundaries", "Downtime Metrics"],
    topics: ["License Grant Structure", "Seat Capacity Limitations", "Service Level Metrics", "Data Encryption Targets", "Payload Ownership Retention", "International Data Processing", "ARR Subscription Pricing", "Source Code Retention", "Acceptable Navigation Use", "Scheduled Maintenance Windows", "Liability Hard Caps", "Patent Infringement Shields", "Renewal Architecture", "Data Exfiltration Following Termination", "Jurisdictional Mandates"]
  }
};

const uniqueStructures = [
  (topic, p1, p2) => '<p>The formal execution of this distinct provision extensively outlines the exact parameters governing <strong>' + topic + '</strong>. Under standard operational mechanics, the heavily involved ' + p1 + ' actively retains baseline liability.</p><ul><li>Direct mitigation is unilaterally expected from the ' + p2 + '.</li><li>Quarterly performance metrics will precisely monitor internal adherence.</li></ul><p><em>Any explicit failure to comply with these core regulations automatically generates a formal warning protocol before triggering drastic protective remedies.</em></p>',
  
  (topic, p1, p2) => '<p>Moving comprehensively forward, both engaged corporate bodies mutually respect the underlying necessity actively defining <strong>' + topic + '</strong>. The ' + p1 + ' inherently acts as the primary executor navigating these localized constraints smoothly.</p><p>Initial requirements demand:</p><ol><li>Verification of the ' + p2 + ' independently within ten (10) consecutive business days.</li><li>Complete absolute integration natively preventing systematic delays effortlessly.</li><li>Detailed deployment reporting explicitly sent utilizing verified corporate channels.</li></ol><p>Strict adherence explicitly mathematically prevents further legal disruption actively.</p>',

  (topic, p1, p2) => '<p>Concerning the heavily scrutinized aspect of <em>' + topic + '</em>, the structural dynamic permanently restricts unauthorized manipulation natively. The <strong>' + p1 + '</strong> actively guarantees seamless compliance navigating the structural framework exactly.</p><p>Specifically, standard execution heavily dictates:</p><ul><li>Profound structural monitoring natively protecting the ' + p2 + ' automatically.</li><li>Rigorous independent external audits actively deploying unconditionally.</li></ul><p>Absolutely no conditional waivers actively exist structurally modifying this base logic independently.</p>',

  (topic, p1, p2) => '<p>This comprehensive operational clause natively governs <strong>' + topic + '</strong>. The ' + p1 + ' singularly operates utilizing maximum professional diligence effectively protecting the structural integrity unconditionally.</p><p>Sequential Response Expectations:</p><ol><li><strong>Immediate Baseline Resolution:</strong> Addressed explicitly concerning ' + p2 + ' completely efficiently.</li><li><strong>Systematic Execution:</strong> Continual operational validation navigating native responsibilities efficiently.</li><li><strong>Final Certification:</strong> Complete unconditional compliance fully successfully verified globally.</li></ol><p><em>The fundamental overriding synergy strictly securely demands absolute flawless bilateral execution precisely mirroring this explicitly defined protocol cleanly.</em></p>',

  (topic, p1, p2) => '<p>In direct response to securing <strong>' + topic + '</strong>, both participating bodies naturally and explicitly agree to cooperate globally. The definitive architectural logic successfully actively limits localized damage perfectly by assigning direct structural mitigation to the ' + p1 + '.</p><p>Operating exclusively outside these bounds cleanly legally requires:</p><ul><li>Substantial independent investigation explicitly protecting the structural ' + p2 + '.</li><li>Heavy financial security uniquely establishing proactive protective buffers unconditionally.</li></ul><p>Failure strictly legally guarantees severe corporate damages inherently.</p>',

  (topic, p1, p2) => '<p>Regarding the meticulous structural tracking securely monitoring <em>' + topic + '</em>, the ' + p1 + ' systematically pledges complete and definitive exact adherence natively. Operational synergy comprehensively seamlessly legally expects minimal baseline disruptions when properly navigating the internal ' + p2 + '.</p><ol><li>Active tracking confidently provides exact precision and secure oversight.</li><li>Reactive modifications reliably mitigate seamlessly efficiently.</li></ol><p><strong>Notice:</strong> Specific formal notifications require immediate independent verification correctly naturally.</p>',

  (topic, p1, p2) => '<p>This robust and fully protective structure operates specifically to handle the complex nuances surrounding <strong>' + topic + '</strong>. At no point should the ' + p1 + ' assume that their baseline duties regarding the ' + p2 + ' are waived or currently suspended.</p><ul><li>Routine validation explicitly prevents unexpected fiscal leakage.</li><li>Strict adherence definitively protects the corporate hierarchy globally.</li></ul><p>Failure to correctly operate within these margins inherently grants the alternate party sweeping legal recourse.</p>',

  (topic, p1, p2) => '<p>As a foundational element of this legal instrument, <strong>' + topic + '</strong> is carefully established to ensure both sides understand their explicit roles. The ' + p1 + ' takes primary ownership over the tracking and enforcement. By signing below, the associated risks directly surrounding the ' + p2 + ' are mutually acknowledged.</p><ul><li>Daily operational oversight remains uncompromised.</li><li>Emergency protocols are clearly outlined in the accompanying procedural handbook.</li></ul><p>Any modifications to this clause must be approved by central corporate risk management.</p>',

  (topic, p1, p2) => '<p>To prevent unnecessary operational friction, the parameters defining <strong>' + topic + '</strong> are laid out with precision. Without exception, the ' + p1 + ' must actively verify all incoming structural requests relating directly to the ' + p2 + '.</p><ol><li>Step one requires formal documentation submission.</li><li>Step two mandates a cross-functional review period lasting no less than seventy-two hours.</li></ol><p><em>Bypassing this established workflow constitutes a severe material breach and allows the injured party to seek immediate liquidated damages.</em></p>',

  (topic, p1, p2) => '<p>Furthermore, under the strict guidelines encapsulating <em>' + topic + '</em>, the prevailing assumption is that the ' + p1 + ' maintains continuous oversight. This specifically functions to safeguard the long-term utility of the ' + p2 + ' against unforeseen geopolitical or economic turbulence.</p><p>Important conditions to highlight:</p><ul><li>Automatic suspension of operations occurs upon detection of critical threshold violations.</li><li>Third-party arbitrators must resolve technical deadlocks within thirty days.</li></ul><p>No further warnings will be issued regarding systemic non-compliance.</p>',

  (topic, p1, p2) => '<p>The strategic administration of <strong>' + topic + '</strong> explicitly binds the ' + p1 + ' to a standard of absolute transparency. Any structural adjustments or operational pivots impacting the ' + p2 + ' must be formally registered and stamped by the compliance officer.</p><p>Protocol execution pathways:</p><ol><li><strong>Primary Pathway:</strong> Direct notification and collaborative adjustment.</li><li><strong>Secondary Pathway:</strong> Unilateral emergency action followed by formal justification.</li></ol><p>Should standard workflows fail, executive leadership must instantly assume direct logistical control.</p>',

  (topic, p1, p2) => '<p>It is mutually agreed and securely documented that <strong>' + topic + '</strong> represents a cornerstone of this specific agreement. Neither the ' + p1 + ' nor any of their external contractors may abandon their responsibilities directly concerning the structural ' + p2 + '.</p><ul><li>All records must be retained securely for exactly seven calendar years.</li><li>Bi-annual audits are non-negotiable and must be funded completely by the initiating party.</li></ul><p><em>Any attempts to circumvent the audit requirements will result in a formalized legal injunction.</em></p>',

  (topic, p1, p2) => '<p>Explicitly detailing the boundaries of <em>' + topic + '</em>, this specific legal section serves to completely formally shield the ' + p1 + ' from unwarranted and heavily excessive operational liability. In particular, any actions natively engaging the ' + p2 + ' are heavily scrutinized.</p><ol><li>Preliminary assessments must thoroughly catalog existing deficiencies.</li><li>Subsequent integration must mathematically prove structural feasibility before deployment.</li></ol><p>This careful, dual-layer approach effectively mitigates virtually all catastrophic failure scenarios commonly encountered in this industry sector.</p>',

  (topic, p1, p2) => '<p>Operating under the highest legal standards, <strong>' + topic + '</strong> fundamentally dictates the exact sequence of events required when interacting securely with the ' + p1 + '. Protective measures are deeply reliant upon the proper coordination surrounding the ' + p2 + '.</p><ol><li>A designated liaison must be officially appointed prior to system access.</li><li>Weekly briefings must actively monitor progress efficiently.</li></ol><p><em>Any breach natively triggers an automatic review by the internal compliance board explicitly.</em></p>',

  (topic, p1, p2) => '<p>Finally, concerning the comprehensive management covering <em>' + topic + '</em>, it is officially resolved that the ' + p1 + ' will provide all necessary logistical support organically required by the ' + p2 + '.</p><ul><li>This definitively covers all unforeseen architectural hurdles.</li><li>The structural protocol gracefully minimizes extended downtime and prevents system fragmentation.</li></ul><p>By establishing this final provision, all previous localized verbal negotiations natively covering these distinct parameters are formally superseded and rendered legally void.</p>'
];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Function to shuffle array
function shuffle(array) {
  let currentIndex = array.length,  randomIndex;
  while (currentIndex != 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

let resultData = {};

const templateKeys = Object.keys(contractData);

templateKeys.forEach(template => {
  const info = contractData[template];
  resultData[template] = [];
  
  // UNIQUE SHUFFLED STRUCTURAL ORDER PER TEMPLATE
  const shuffledStructures = shuffle([...uniqueStructures]);
  
  for (let i = 0; i < 15; i++) {
    const p1 = getRandomItem(info.phrases);
    const p2 = getRandomItem(info.phrases);
    const topicTitle = info.topics[i];
    
    // Uses a completely different ordered structure for each template
    const contentPayload = shuffledStructures[i](topicTitle, p1, p2);
    
    resultData[template].push({
      title: topicTitle,
      content: contentPayload
    });
  }
});

let finalJS = "// Absolutely randomized unique structures explicitly mapping distinct combinations\\n";
finalJS += "export const TEMPLATES_DATA: Record<string, { title: string; content: string }[]> = ";
finalJS += JSON.stringify(resultData, null, 2);
finalJS += ";";

const outputPath = path.join(__dirname, 'src', 'lib', 'templateData.ts');
fs.writeFileSync(outputPath, finalJS, 'utf8');

console.log("SUCCESSFULLY SHUFFLED AND OVERWRITTEN " + outputPath);
