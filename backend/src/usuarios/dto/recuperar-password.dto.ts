import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RecuperarPasswordDto {
  @ApiProperty({
    example: 'usuario@example.com',
    description: 'Correo electrónico de la cuenta a recuperar',
  })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  correo!: string;
}
