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
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateUserDto, UpdateUserDto } from "../dto/user.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // POST /api/users
  @Post()
  create(@Body() dto: CreateUserDto) {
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
    @Query("minAge") minAge?: string,
    @Query("maxAge") maxAge?: string,
    @Query("minFame") minFame?: string,
    @Query("maxFame") maxFame?: string,
    @Query("distance") distance?: string,
    @Query("interests") interests?: string | string[],
    @Query("page") page?: string,
  ) {
    const parsedInterests =
      typeof interests === "string" ? interests.split(",") : interests;

    const parsedPage = page && +page > 0 ? +page : 1;

    return this.usersService.findWithFilters({
      minAge: minAge ? +minAge : undefined,
      maxAge: maxAge ? +maxAge : undefined,
      minFame: minFame ? +minFame : undefined,
      maxFame: maxFame ? +maxFame : undefined,
      distance: distance ? +distance * 0.62137119 : undefined, // convert to miles from km input
      interests: parsedInterests,
      page: parsedPage,
    });
  }

  // PUT /api/users/me
  @UseGuards(JwtAuthGuard)
  @Put("me")
  updateMe(@Req() req: Request, @Body() dto: UpdateUserDto) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    return this.usersService.update(req.user.authUserId, dto);
  }
}
