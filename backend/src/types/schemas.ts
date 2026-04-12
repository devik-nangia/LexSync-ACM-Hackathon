import { z } from 'zod';

// Auth schemas
export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(2),
  role: z.enum(['lawyer', 'client', 'company', 'compliance', 'admin']),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const ResetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(8),
});

// Contract schemas
export const CreateContractSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  template_id: z.string().uuid().optional(),
});

export const UpdateContractSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'in_negotiation', 'pending_signature', 'signed', 'archived']).optional(),
});

export const InvitePartySchema = z.object({
  email: z.string().email(),
  branch_name: z.string().min(1),
  role_in_contract: z.enum(['moderator', 'editor']),
});

// Clause schemas
export const CreateClauseSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  intent_tag: z.enum(['risk_reduction', 'regulatory', 'client_request', 'ambiguity_fix', 'commercial', 'other']),
  intent_note: z.string().max(200).optional(),
});

export const UpdateClauseSchema = z.object({
  title: z.string().min(1).optional(),
  order_index: z.number().int().optional(),
  status: z.enum(['untouched', 'in_progress', 'conflict', 'agreed']).optional(),
});

export const CreateVersionSchema = z.object({
  content: z.string().min(1),
  intent_tag: z.enum(['risk_reduction', 'regulatory', 'client_request', 'ambiguity_fix', 'commercial', 'other']),
  intent_note: z.string().max(200).optional(),
  branch_name: z.string().min(1),
  is_offline_commit: z.boolean().optional(),
  offline_created_at: z.string().datetime().optional(),
});

// Merge request schemas
export const CreateMergeRequestSchema = z.object({
  title: z.string().min(1),
  from_branch: z.string().min(1),
  to_branch: z.string().min(1),
  clause_id: z.string().uuid().optional(),
});

export const UpdateMergeRequestSchema = z.object({
  status: z.enum(['open', 'under_review', 'approved', 'rejected', 'merged']),
});

// Conflict resolution schemas
export const ResolveConflictSchema = z.object({
  resolution_type: z.enum(['accept_a', 'accept_b', 'ai_suggestion', 'custom']),
  resolution_content: z.string().optional(),
});

// Diff schemas
export const TextDiffSchema = z.object({
  version_a_id: z.string().uuid(),
  version_b_id: z.string().uuid(),
});

// AI schemas
export const ConflictSuggestionSchema = z.object({
  conflict_id: z.string().uuid(),
});

export const ExtractObligationsSchema = z.object({
  contract_id: z.string().uuid(),
});

export const RiskFlagsSchema = z.object({
  version_id: z.string().uuid(),
});

// Sync schemas
export const SyncPushSchema = z.object({
  operations: z.array(z.object({
    id: z.string().uuid(),
    operation_type: z.enum([
      'clause_version_create',
      'clause_agree',
      'conflict_resolve',
      'comment_create',
      'clause_create',
      'clause_delete',
    ]),
    payload: z.record(z.string(), z.any()),
    contract_id: z.string().uuid(),
    branch_name: z.string(),
    created_at: z.string().datetime(),
    retry_count: z.number().int(),
  })),
});

// Obligation schemas
export const CreateObligationSchema = z.object({
  description: z.string().min(1),
  clause_id: z.string().uuid().optional(),
  responsible_party_id: z.string().uuid().optional(),
  due_date: z.string().optional(),
});

export const UpdateObligationSchema = z.object({
  description: z.string().min(1).optional(),
  status: z.enum(['upcoming', 'due_soon', 'overdue', 'completed']).optional(),
  due_date: z.string().optional(),
  responsible_party_id: z.string().uuid().optional(),
});

// Template schemas
export const CreateTemplateSchema = z.object({
  title: z.string().min(1),
  category: z.enum(['nda', 'employment', 'vendor', 'investment', 'freelance', 'other']),
  is_public: z.boolean().optional(),
});

// Comment schemas
export const CreateCommentSchema = z.object({
  content: z.string().min(1),
  clause_version_id: z.string().uuid(),
  parent_comment_id: z.string().uuid().optional(),
});
