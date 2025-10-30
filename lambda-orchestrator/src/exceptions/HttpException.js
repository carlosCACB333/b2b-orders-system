class HttpException extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.message = message;
  }
}

class BadRequestException extends HttpException {
  constructor(message) {
    super(400, message);
  }
}

class UnauthorizedException extends HttpException {
  constructor(message) {
    super(401, message);
  }
}

class ForbiddenException extends HttpException {
  constructor(message) {
    super(403, message);
  }
}

class NotFoundException extends HttpException {
  constructor(message) {
    super(404, message);
  }
}

class ConflictException extends HttpException {
  constructor(message) {
    super(409, message);
  }
}

class InternalServerErrorException extends HttpException {
  constructor(message) {
    super(500, message);
  }
}
class ServiceUnavailableException extends HttpException {
  constructor(message) {
    super(503, message);
  }
}

module.exports = {
  HttpException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  ServiceUnavailableException,
};
