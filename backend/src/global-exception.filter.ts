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
      if (exception.code === "23503" || "23503") {
        httpStatus = HttpStatus.CONFLICT;
      } else {
        httpStatus = HttpStatus.BAD_REQUEST;
      }
      message = exception.message;
    } else if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();

      const res = exception.getResponse();
      if (typeof res === "object" && "message" in res) {
        message = res.message as string;
      } else {
        message = exception.message;
      }
    }

    // TODO only for dev, should be removed after
    if (exception instanceof HttpException && exception.getStatus() === 401) {
      // console.log("401 UNAUTHORIZED");
    } else {
      // console.log("EXCEPTION", exception);
    }

    const responseBody = {
      statusCode: httpStatus,
      message,
    };

    httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
  }
}

// TODO if this proves annoying again
// https://docs.nestjs.com/exception-filters#exception-filters-1
// look at switching it to a spesifc exception filter
// It's possible pg has a type
// import { DatabaseError } from "pg";
// that could be used for the filter, would make life simpler, that's for sure
