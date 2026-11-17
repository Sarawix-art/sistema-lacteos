import {
  Body,
  Controller,
  Post,
  Get,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { UsuariosService } from './usuarios.service.js';
import { PasswordRecoveryService } from './password-recovery.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { Roles } from './decorators/roles.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RecuperarPasswordDto } from './dto/recuperar-password.dto.js';
import { RestablecerPasswordDto } from './dto/restablecer-password.dto.js';

const VALIDACION_LOCAL = new ValidationPipe({
  whitelist: true,
  transform: true,
});

@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly passwordRecoveryService: PasswordRecoveryService,
  ) {}

  // INICIAR SESIÓN
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiOkResponse({
    description: 'Sesión iniciada correctamente',
    schema: {
      example: {
        mensaje: 'Inicio de sesión exitoso',
        access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        usuario: {
          id_usuario: 1,
          nombre: 'Ana',
          apellido: 'Pérez',
          correo: 'ana@example.com',
          rol: 'ADMINISTRADOR',
        },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Correo o contraseña incorrectos',
  })
  @ApiBadRequestResponse({
    description: 'Datos de inicio de sesión inválidos',
  })
  @UsePipes(VALIDACION_LOCAL)
  iniciarSesion(@Body() datos: LoginDto) {
    return this.usuariosService.iniciarSesion(datos.correo, datos.password);
  }

  // SOLICITAR RECUPERACIÓN DE CONTRASEÑA
  @Post('recuperar-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Solicitar enlace de recuperación de contraseña',
    description:
      'Siempre responde con un mensaje genérico para no revelar si el correo está registrado.',
  })
  @ApiOkResponse({
    description: 'Solicitud registrada',
    schema: {
      example: {
        mensaje:
          'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Correo electrónico inválido',
  })
  @UsePipes(VALIDACION_LOCAL)
  solicitarRecuperacion(@Body() datos: RecuperarPasswordDto) {
    return this.passwordRecoveryService.solicitarRecuperacion(datos.correo);
  }

  // RESTABLECER CONTRASEÑA
  @Post('restablecer-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Restablecer contraseña con el token del correo',
  })
  @ApiOkResponse({
    description: 'Contraseña restablecida',
    schema: {
      example: {
        mensaje: 'Contraseña restablecida correctamente',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Token inválido, expirado o datos inválidos',
  })
  @UsePipes(VALIDACION_LOCAL)
  restablecerPassword(@Body() datos: RestablecerPasswordDto) {
    return this.passwordRecoveryService.restablecerPassword(
      datos.token,
      datos.password,
    );
  }

  // PERFIL: CUALQUIER USUARIO AUTENTICADO
  @Get('perfil')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener el perfil del usuario autenticado' })
  @ApiOkResponse({
    description: 'Datos del token JWT',
    schema: {
      example: {
        mensaje: 'Acceso autorizado',
        usuario: {
          sub: 1,
          correo: 'ana@example.com',
          rol: 'ADMINISTRADOR',
          iat: 1710000000,
          exp: 1710003600,
        },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @UseGuards(JwtAuthGuard)
  obtenerPerfil(@Req() request: any) {
    return {
      mensaje: 'Acceso autorizado',
      usuario: request.user,
    };
  }

  // RUTA EXCLUSIVA PARA CLIENTES
  @Get('zona-cliente')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Zona exclusiva para clientes' })
  @ApiOkResponse({
    description: 'Acceso permitido al rol CLIENTE',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no es CLIENTE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENTE')
  zonaCliente() {
    return {
      mensaje: 'Bienvenido a la zona de clientes',
    };
  }

  // RUTA EXCLUSIVA PARA ADMINISTRADORES
  @Get('administracion')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Panel exclusivo para administradores' })
  @ApiOkResponse({
    description: 'Acceso permitido al rol ADMINISTRADOR',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @ApiForbiddenResponse({
    description: 'El usuario no es ADMINISTRADOR',
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMINISTRADOR')
  administracion() {
    return {
      mensaje: 'Bienvenido al panel de administración',
    };
  }
}
