import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    // In certain situations `httpAdapter` might not be available in the
    // constructor method, thus we should resolve it here.
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Internal server error";

    httpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Check if it's a Postgres error from the `pg` library
    if (
      typeof exception === "object" &&
      exception !== null &&
      "code" in exception &&
      typeof (exception as any).code === "string" &&
      "message" in exception &&
      typeof (exception as any).message === "string"
    ) {
      httpStatus = HttpStatus.BAD_REQUEST;
      message = (exception as any).message;
    }
    // If it's a standard HttpException
    else if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();
      message = exception.message;
    }

    const responseBody = {
      statusCode: httpStatus,
      message,
    };

    httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
  }
}
