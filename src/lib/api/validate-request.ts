/**
 * Zod Validation Middleware
 *
 * Helper chuẩn hóa để parse và validate request body với Zod schema.
 * Trả về data đã được type-safe hoặc NextResponse 400 nếu validation thất bại.
 *
 * Cách dùng:
 * ```ts
 * const result = await validateBody(request, CreateOrderSchema);
 * if (result instanceof NextResponse) return result; // 400 Bad Request
 * const { items, shippingAddress } = result; // Typed safely
 * ```
 */

import { NextRequest, NextResponse } from 'next/server';
import { z, ZodSchema } from 'zod';
import { ResponseWrapper } from '@/lib/api/api-response';

export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Parse và validate body của NextRequest theo Zod schema.
 * Trả về typed data hoặc NextResponse 422 với chi tiết lỗi.
 */
export async function validateBody<T>(
  request: NextRequest,
  schema: ZodSchema<T>
): Promise<T | NextResponse> {
  let rawBody: unknown;

  try {
    const text = await request.text();
    if (!text || text.trim().length === 0) {
      return ResponseWrapper.error('Request body is empty', 400);
    }
    rawBody = JSON.parse(text);
  } catch {
    return ResponseWrapper.error('Invalid JSON body', 400);
  }

  const result = schema.safeParse(rawBody);

  if (!result.success) {
    const errors: ValidationError[] = result.error.issues.map((err) => ({
      field: err.path.join('.') || 'root',
      message: err.message,
    }));

    return NextResponse.json(
      {
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors,
        timestamp: new Date().toISOString(),
      },
      { status: 422 }
    );
  }

  return result.data;
}

/**
 * Parse và validate query parameters của NextRequest theo Zod schema.
 */
export function validateQuery<T>(request: NextRequest, schema: ZodSchema<T>): T | NextResponse {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const result = schema.safeParse(searchParams);

  if (!result.success) {
    const errors: ValidationError[] = result.error.issues.map((err) => ({
      field: err.path.join('.') || 'root',
      message: err.message,
    }));

    return NextResponse.json(
      {
        success: false,
        message: 'Query parameters không hợp lệ',
        errors,
        timestamp: new Date().toISOString(),
      },
      { status: 422 }
    );
  }

  return result.data;
}

// Re-export z for convenience
export { z };
