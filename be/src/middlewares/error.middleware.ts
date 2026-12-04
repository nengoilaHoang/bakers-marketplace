import { HttpError, UnauthorizedError } from '#/utils/http-errors.js';
import type { NextFunction, Request, Response } from 'express';
import { ZodError, z } from 'zod';

// Câu báo lỗi mặc định của Zod (khi schema không tự đặt message) hiện bằng tiếng Việt cho người dùng.
z.config(z.locales.vi());

// Lỗi của express.json() khi body hỏng hoặc quá lớn (có `type` do body-parser gắn vào).
const BODY_PARSER_ERRORS: Record<string, [number, string]> = {
  'entity.parse.failed': [400, 'Dữ liệu gửi lên không đúng định dạng.'],
  'entity.too.large': [413, 'Dữ liệu gửi lên quá lớn.'],
};

export function errorMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof HttpError) {
    console.error(`[ERROR] ${error.statusCode} - ${error.message}`);
  }
  if (error instanceof UnauthorizedError) {
    res.status(401).json({
      message: error.message,
      code: error.code,
    });

    return;
  }
  if (error instanceof ZodError) {
    console.error('[ERROR] Validation failed', error.issues);
    res.status(400).json({
      message: 'Thông tin gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.',
      errors: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });

    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
    });
    return;
  }

  const bodyError =
    error && typeof error === 'object' && 'type' in error
      ? BODY_PARSER_ERRORS[String(error.type)]
      : undefined;
  if (bodyError) {
    res.status(bodyError[0]).json({ message: bodyError[1] });
    return;
  }

  console.error('[ERROR]', error);

  res.status(500).json({ message: 'Đã có lỗi xảy ra. Vui lòng thử lại sau.' });
}
