import { Controller, Get, OnModuleInit, Request } from "@nestjs/common";
import { Request as ExpressRequest, Router } from "express";

@Controller()
export class AppController {
  // GET /api/ list all routs and their verb
  @Get()
  root(@Request() req: ExpressRequest) {
    const router = req.app.router;
    return {
      routes: router.stack
        .map((layer) => {
          if (layer.route) {
            const path = layer.route?.path;
            const method = layer.route?.stack[0].method;
            return { verb: method.toUpperCase(), path: path };
          }
        })
        .filter((item) => item !== undefined),
    };
  }
}
