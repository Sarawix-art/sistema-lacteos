import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RestablecerPasswordDto {
  @ApiProperty({
    description: 'Token opaco recibido en el correo de recuperación',
    example: '9f8c2b...token...',
  })
  @IsString({ message: 'El token es obligatorio' })
  @MinLength(32, { message: 'El token no es válido' })
  @MaxLength(128, { message: 'El token no es válido' })
  token!: string;

  @ApiProperty({
    description:
      'Nueva contraseña (mínimo 8 caracteres, mayúscula, minúscula, número y carácter especial)',
    example: 'NuevaClave123!',
    minLength: 8,
    maxLength: 72,
  })
  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, {
    message: 'La contraseña debe tener al menos 8 caracteres',
  })
  @MaxLength(72, {
    message: 'La contraseña no puede superar los 72 caracteres',
  })
  password!: string;
}
