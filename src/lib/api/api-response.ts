import { NextResponse } from 'next/server';

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  pagination?: unknown;
  metadata?: unknown;
  error?: string;
  timestamp: string;
};

export class ResponseWrapper {
  static success<T>(
    data: T | null = null,
    message?: string,
    status: number = 200,
    pagination?: unknown,
    metadata?: unknown
  ) {
    return NextResponse.json(
      {
        success: true,
        message,
        data,
        pagination,
        metadata,
        timestamp: new Date().toISOString(),
      },
      { status }
    );
  }

  static error(error: string, status: number = 400, details?: unknown) {
    return NextResponse.json(
      {
        success: false,
        error,
        message: error,
        details,
        timestamp: new Date().toISOString(),
      },
      { status }
    );
  }

  static unauthorized(message: string = 'Unauthorized', details?: unknown) {
    return this.error(message, 401, details);
  }

  static badRequest(message: string = 'Bad Request', details?: unknown) {
    return this.error(message, 400, details);
  }

  static forbidden(message: string = 'Forbidden', details?: unknown) {
    return this.error(message, 403, details);
  }

  static notFound(message: string = 'Not Found', details?: unknown) {
    return this.error(message, 404, details);
  }

  static serverError(message: string = 'Internal Server Error', error?: unknown) {
    return this.error(message, 500, process.env.NODE_ENV === 'development' ? error : undefined);
  }
}
