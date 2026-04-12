export type TemplateCategory = 'nda' | 'employment' | 'vendor' | 'investment' | 'freelance' | 'other';

export type TemplateClause = {
  title: string;
  content: string;
};

export type BuiltinTemplate = {
  id: string;
  title: string;
  category: TemplateCategory;
  createdBy: string;
  isPublic: true;
  clauseCount: number;
  createdAt: Date;
  updatedAt: Date;
  creator: {
    id: string;
    fullName: string;
  };
  isBuiltin: true;
};

export const LIBRARY_CREATOR = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'LexSync Library',
};

export const BUILTIN_TEMPLATE_TIMESTAMP = new Date('2026-04-10T00:00:00.000Z');

export const html = (...paragraphs: string[]) => paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('');
