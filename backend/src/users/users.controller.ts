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
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from "express";
import "../auth/auth-user.types";

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}


  // POST /api/users
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  // GET /api/users/:id
  @UseGuards(JwtAuthGuard) 
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  // GET /api/users
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // PUT /api/users/me
  @UseGuards(JwtAuthGuard)
  @Put('me')
  updateMe(@Req() req: Request, @Body() dto: UpdateUserDto) {
    console.log("req.user", !req.user || !req.user.authUserId);
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(`User id ${req.user?.authUserId} not found`, HttpStatus.NOT_FOUND);
    }
    return this.usersService.update(req.user.authUserId, dto);
  }
}
