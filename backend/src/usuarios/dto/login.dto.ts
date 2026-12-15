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
    example: 'MiClave123!',
    description: 'Contraseña de la cuenta',
  })
  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(1, { message: 'La contraseña es obligatoria' })
  password!: string;

  @ApiProperty({
    example: '9f8c2b5a1d4e...',
    description: 'Identificador del CAPTCHA obtenido en GET /usuarios/captcha',
  })
  @IsString({ message: 'El CAPTCHA es obligatorio' })
  @MinLength(1, { message: 'El CAPTCHA es obligatorio' })
  captcha_id!: string;

  @ApiProperty({
    example: '12',
    description: 'Resultado de la operación mostrada en el CAPTCHA',
  })
  @IsString({ message: 'La respuesta del CAPTCHA es obligatoria' })
  @MinLength(1, { message: 'La respuesta del CAPTCHA es obligatoria' })
  captcha_respuesta!: string;
}
