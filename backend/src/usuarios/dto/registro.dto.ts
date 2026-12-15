import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegistroDto {
  @ApiProperty({ example: 'María', description: 'Nombres del cliente' })
  @IsString({ message: 'El nombre es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  @Matches(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/, {
    message: 'El nombre solo puede contener letras y espacios',
  })
  nombre!: string;

  @ApiProperty({ example: 'Quispe', description: 'Apellidos del cliente' })
  @IsString({ message: 'El apellido es obligatorio' })
  @MinLength(2, { message: 'El apellido debe tener al menos 2 caracteres' })
  @MaxLength(100, {
    message: 'El apellido no puede superar los 100 caracteres',
  })
  @Matches(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/, {
    message: 'El apellido solo puede contener letras y espacios',
  })
  apellido!: string;

  @ApiProperty({
    example: 'maria.quispe@example.com',
    description: 'Correo electrónico de acceso (único)',
  })
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  @MaxLength(150, {
    message: 'El correo no puede superar los 150 caracteres',
  })
  correo!: string;

  @ApiProperty({
    example: 'ClaveSegura123!',
    description:
      'Contraseña con al menos 8 caracteres, mayúscula, minúscula, número y carácter especial',
  })
  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, {
    message: 'La contraseña debe tener al menos 8 caracteres',
  })
  @MaxLength(72, {
    message: 'La contraseña no puede superar los 72 caracteres',
  })
  password!: string;

  @ApiProperty({
    example: '9876543',
    description: 'Carnet de identidad (único por cliente)',
  })
  @IsString({ message: 'El CI es obligatorio' })
  @Matches(/^[A-Za-z0-9-]{5,20}$/, {
    message: 'El CI debe tener entre 5 y 20 caracteres alfanuméricos',
  })
  ci!: string;

  @ApiProperty({
    example: '71234567',
    description: 'Número de teléfono de contacto',
  })
  @IsString({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+\-\s()]{7,20}$/, {
    message: 'El teléfono debe tener entre 7 y 20 dígitos válidos',
  })
  telefono!: string;

  @ApiPropertyOptional({
    example: 'Av. América #123, Cochabamba',
    description: 'Dirección de entrega (opcional)',
  })
  @IsOptional()
  @IsString({ message: 'La dirección debe ser texto' })
  @MaxLength(200, {
    message: 'La dirección no puede superar los 200 caracteres',
  })
  direccion?: string;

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
