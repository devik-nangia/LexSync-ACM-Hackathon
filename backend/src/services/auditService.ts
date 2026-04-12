import { prisma } from '../lib/prisma';
import { hashAuditEvent } from '../utils/hash';
import { AuditEventType } from '@prisma/client';

interface CreateAuditEventParams {
  contractId: string;
  clauseId?: string;
  actorId: string;
  eventType: AuditEventType;
  description: string;
  metadata?: object;
}

export async function createAuditEvent(params: CreateAuditEventParams): Promise<void> {
  try {
    // Get the last audit event for this contract to chain hashes
    const lastEvent = await prisma.auditEvent.findFirst({
      where: { contractId: params.contractId },
      orderBy: { createdAt: 'desc' },
    });

    const timestamp = new Date().toISOString();
    const metadata = params.metadata || {};

    const eventHash = hashAuditEvent({
      eventType: params.eventType,
      actorId: params.actorId,
      contractId: params.contractId,
      clauseId: params.clauseId,
      timestamp,
      metadata,
      previousHash: lastEvent?.eventHash,
    });

    await prisma.auditEvent.create({
      data: {
        contractId: params.contractId,
        clauseId: params.clauseId,
        actorId: params.actorId,
        eventType: params.eventType,
        description: params.description,
        metadata,
        eventHash,
        previousHash: lastEvent?.eventHash,
      },
    });
  } catch (err) {
    // Audit events should never crash the main flow
    console.error('Failed to create audit event:', err);
  }
}
