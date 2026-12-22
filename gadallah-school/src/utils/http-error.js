'use strict';

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'لازم تسجل الدخول') {
    return new HttpError(401, message);
  }

  static forbidden(message = 'مش مسموح لك بالحاجة دي') {
    return new HttpError(403, message);
  }

  static notFound(message = 'الحاجة المطلوبة مش موجودة') {
    return new HttpError(404, message);
  }

  static conflict(message, details) {
    return new HttpError(409, message, details);
  }

  static unprocessable(message, details) {
    return new HttpError(422, message, details);
  }
}

module.exports = HttpError;
