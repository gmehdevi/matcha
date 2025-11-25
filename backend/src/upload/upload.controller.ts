import {
  Controller,
  Post,
  Get,
  Param,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Res,
  UseGuards,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
@Controller("upload")
export class UploadController {
  @UseGuards(JwtAuthGuard)
  @Post("")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: "./uploads/",
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + "-" + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, callback) => {
        const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
        if (!allowedTypes.includes(file.mimetype)) {
          return callback(
            new BadRequestException(
              "Only JPEG, PNG, and GIF files are allowed.",
            ),
            false,
          );
        }
        callback(null, true);
      },
      limits: {
        fileSize: 420000,
      },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("Invalid file upload");
    }

    return {
      message: "Upload successful",
      filename: file.filename,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get(":filename")
  getFile(@Param("filename") filename: string, @Res() res: Response) {
    const filePath = `./uploads/${filename}`;
    // Check if the file exists
    if (!filename || !filename.match(/^[a-zA-Z0-9-_]+\.(jpg|jpeg|png|gif|JPG|JPEG|PNG|GIF)$/)) {
      throw new BadRequestException("Invalid filename");
    }
    res.sendFile(filePath, { root: "." }, (err: Error) => {
      if (err) {
        throw new BadRequestException("File not found");
      }
    });
  }
}
