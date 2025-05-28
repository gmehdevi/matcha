import {
  Controller,
  FileTypeValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";

@Controller("upload")
export class UploadController {
  @Post("")
  @UseInterceptors(FileInterceptor("file"))
  uploadImage(
    @UploadedFile( 
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 420000 }),
          new FileTypeValidator({ fileType: /(image\/(jpg|png|gif))/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    console.log(file)
    return { message: "success" };
  }
}
