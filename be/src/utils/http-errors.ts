export class HttpError extends Error {
  constructor(
    readonly statusCode: number = 500,
    readonly message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends HttpError {
  constructor(message = 'Yêu cầu không hợp lệ.', code?: string) {
    super(400, message, code);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(401, message, code);
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = 'Bạn không có quyền thực hiện thao tác này.', code?: string) {
    super(403, message, code);
  }
}

export class NotFoundError extends HttpError {
  constructor(message = 'Không tìm thấy dữ liệu.', code?: string) {
    super(404, message, code);
  }
}

export class NotAcceptableError extends HttpError {
  constructor(message = 'Yêu cầu không được chấp nhận.', code?: string) {
    super(406, message, code);
  }
}

export class ConflictError extends HttpError {
  constructor(message = 'Dữ liệu vừa bị thay đổi. Vui lòng tải lại trang.', code?: string) {
    super(409, message, code);
  }
}

export class UnsupportedMediaTypeError extends HttpError {
  constructor(message = 'Định dạng dữ liệu không được hỗ trợ.', code?: string) {
    super(415, message, code);
  }
}

export class UnprocessableEntityError extends HttpError {
  constructor(message = 'Không xử lý được yêu cầu.', code?: string) {
    super(422, message, code);
  }
}

export class InternalServerError extends HttpError {
  constructor(message = 'Đã có lỗi xảy ra. Vui lòng thử lại sau.', code?: string) {
    super(500, message, code);
  }
}
