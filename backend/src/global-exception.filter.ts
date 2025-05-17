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
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Internal server error";

    if (
      typeof exception === "object" &&
      exception !== null &&
      "code" in exception &&
      typeof exception.code === "string" &&
      "message" in exception &&
      typeof exception.message === "string"
      // TODO check if there is a better way to detect posgress errors
    ) {
      httpStatus = HttpStatus.BAD_REQUEST;
      message = (exception as any).message;
    }
    else if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();

      const res = exception.getResponse();
      if (typeof res === "object" && "message" in res) {
        message = (res.message as string);
      } else {
        message = exception.message;
      }
    }

    const responseBody = {
      statusCode: httpStatus,
      message,
    };

    httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
  }
}
