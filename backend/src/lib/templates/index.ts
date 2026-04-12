import { employmentAgreementClauses } from './employment';
import { independentContractorClauses } from './freelance';
import { convertibleNoteClauses } from './investment';
import { commercialLeaseClauses } from './lease';
import { masterServicesAgreementClauses } from './msa';
import { mutualNdaClauses } from './nda';
import {
  BuiltinTemplate,
  BUILTIN_TEMPLATE_TIMESTAMP,
  LIBRARY_CREATOR,
  TemplateCategory,
  TemplateClause,
} from './shared';

export type { BuiltinTemplate, TemplateCategory, TemplateClause } from './shared';

export const TEMPLATES_DATA: Record<string, TemplateClause[]> = {
  'Mutual Non-Disclosure Agreement (NDA)': mutualNdaClauses,
  'Employment Agreement': employmentAgreementClauses,
  'Master Services Agreement': masterServicesAgreementClauses,
  'Convertible Promissory Note': convertibleNoteClauses,
  'Independent Contractor Agreement': independentContractorClauses,
  'Commercial Lease Agreement': commercialLeaseClauses,
};

const BUILTIN_TEMPLATE_CONFIG: Array<{
  id: string;
  title: keyof typeof TEMPLATES_DATA;
  category: TemplateCategory;
}> = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    title: 'Mutual Non-Disclosure Agreement (NDA)',
    category: 'nda',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    title: 'Employment Agreement',
    category: 'employment',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    title: 'Master Services Agreement',
    category: 'vendor',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    title: 'Convertible Promissory Note',
    category: 'investment',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    title: 'Independent Contractor Agreement',
    category: 'freelance',
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    title: 'Commercial Lease Agreement',
    category: 'other',
  },
];

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = BUILTIN_TEMPLATE_CONFIG.map((template) => ({
  id: template.id,
  title: template.title,
  category: template.category,
  createdBy: LIBRARY_CREATOR.id,
  isPublic: true,
  clauseCount: TEMPLATES_DATA[template.title].length,
  createdAt: BUILTIN_TEMPLATE_TIMESTAMP,
  updatedAt: BUILTIN_TEMPLATE_TIMESTAMP,
  creator: LIBRARY_CREATOR,
  isBuiltin: true,
}));

export function getTemplateClausesByTitle(title: string): TemplateClause[] {
  return TEMPLATES_DATA[title] || [];
}

export function getBuiltinTemplateById(id: string): BuiltinTemplate | undefined {
  return BUILTIN_TEMPLATES.find((template) => template.id === id);
}
