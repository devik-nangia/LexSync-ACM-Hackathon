import crypto from 'crypto';

/**
 * Compute SHA-256 hash of a string. Returns hex string.
 */
export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Hash a clause version's content for tamper detection.
 */
export function hashClauseContent(content: string): string {
  return sha256(content);
}

/**
 * Hash an audit event for the blockchain-style chain.
 * Fields: eventType + actorId + contractId + clauseId + timestamp + metadataJson
 */
export function hashAuditEvent(params: {
  eventType: string;
  actorId: string;
  contractId: string;
  clauseId?: string | null;
  timestamp: string;
  metadata: object;
  previousHash?: string | null;
}): string {
  const raw = [
    params.eventType,
    params.actorId,
    params.contractId,
    params.clauseId ?? '',
    params.timestamp,
    JSON.stringify(params.metadata),
    params.previousHash ?? '',
  ].join('|');
  return sha256(raw);
}

/**
 * Hash a full signed contract for integrity.
 */
export function hashContract(content: string): string {
  return sha256(content);
}
