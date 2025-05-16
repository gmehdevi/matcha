import {
  Controller,
  Post,
  Body,
  Get,
  Put,
  UseGuards,
  Req,
  Param,
  HttpException,
  HttpStatus,
  Query,
  ValidationPipe,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateAccountDto, UpdateUserDto, UserQueryDto } from "../dto/user.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // POST /api/users // TODO move this to auth as CreateAccount becasue the user object is not made here it's just the auth object
  @Post()
  create(@Body() dto: CreateAccountDto) {
    return this.usersService.create(dto);
  }

  // GET /api/users/:id
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.usersService.findOne(+id);
  }

  // GET /api/users
  @UseGuards(JwtAuthGuard)
  @Get()
  findFiltered(
    @Query(new ValidationPipe({ transform: true })) query: UserQueryDto,
  ) {
    return this.usersService.findWithFilters(query);
  }

  // PUT /api/users/me
  @UseGuards(JwtAuthGuard)
  @Put("me")
  updateMe(@Req() @Body() dto: UpdateUserDto) {
    return this.usersService.update(dto);
  }
}
