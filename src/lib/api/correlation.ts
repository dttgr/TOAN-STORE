import { NextRequest } from 'next/server';
import { randomUUID } from 'crypto';

export const CORRELATION_HEADER = 'x-correlation-id';
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Extracts or generates a Request Correlation ID from incoming headers.
 * Ensures log traceability across HTTP controllers, Redis workers, and database operations.
 */
export function getCorrelationId(req?: NextRequest): string {
  if (!req) return randomUUID();

  const correlationId =
    req.headers.get(CORRELATION_HEADER) ||
    req.headers.get(REQUEST_ID_HEADER) ||
    req.headers.get('x-trace-id');

  return correlationId || randomUUID();
}

/**
 * Attach Correlation ID to outgoing DTO response headers
 */
export function withCorrelationHeader(
  headers: Headers = new Headers(),
  correlationId?: string
): Headers {
  const cid = correlationId || randomUUID();
  headers.set(CORRELATION_HEADER, cid);
  headers.set(REQUEST_ID_HEADER, cid);
  return headers;
}
