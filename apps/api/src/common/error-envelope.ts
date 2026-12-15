import type { ApiError, ApiErrorCode, FieldError } from '@bora-marca/contracts';
import type { Response } from 'express';

export function sendError(
  res: Response,
  status: number,
  body: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
    fieldErrors?: FieldError[] | undefined;
  },
): void {
  const payload: ApiError = {
    error: {
      code: body.code,
      message: body.message,
      requestId: body.requestId,
      ...(body.fieldErrors ? { fieldErrors: body.fieldErrors } : {}),
    },
  };
  res.status(status).json(payload);
}
