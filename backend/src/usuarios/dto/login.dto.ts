import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'usuario@example.com',
    description: 'Correo electrónico registrado',
  })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  correo!: string;

  @ApiProperty({
    example: 'MiClave123',
    description: 'Contraseña de la cuenta',
  })
  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(1, { message: 'La contraseña es obligatoria' })
  password!: string;
}
