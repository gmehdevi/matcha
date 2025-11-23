import { IsInt, IsString, IsNotEmpty } from "class-validator";

export class ChatMessageDto {
  @IsInt()
  recipientId: number;

  @IsString()
  @IsNotEmpty()
  message: string;
}
