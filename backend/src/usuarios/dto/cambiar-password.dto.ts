import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CambiarPasswordDto {
  @ApiProperty({
    example: 'ClaveActual123!',
    description: 'Contraseña actual del usuario autenticado',
  })
  @IsString({ message: 'La contraseña actual es obligatoria' })
  @MinLength(1, { message: 'La contraseña actual es obligatoria' })
  password_actual!: string;

  @ApiProperty({
    example: 'NuevaClaveSegura456!',
    description:
      'Nueva contraseña (mínimo 8 caracteres, mayúscula, minúscula, número y carácter especial)',
    minLength: 8,
    maxLength: 72,
  })
  @IsString({ message: 'La nueva contraseña es obligatoria' })
  @MinLength(8, {
    message: 'La nueva contraseña debe tener al menos 8 caracteres',
  })
  @MaxLength(72, {
    message: 'La nueva contraseña no puede superar los 72 caracteres',
  })
  password_nueva!: string;
}
