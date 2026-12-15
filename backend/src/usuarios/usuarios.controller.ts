import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { UsuariosService } from './usuarios.service.js';
import { PasswordRecoveryService } from './password-recovery.service.js';
import { CaptchaService } from './captcha.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { Roles } from './decorators/roles.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegistroDto } from './dto/registro.dto.js';
import { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import { RecuperarPasswordDto } from './dto/recuperar-password.dto.js';
import { RestablecerPasswordDto } from './dto/restablecer-password.dto.js';

const VALIDACION_LOCAL = new ValidationPipe({
  whitelist: true,
  transform: true,
});

function obtenerContexto(request: any) {
  return {
    ip: request?.ip ?? request?.socket?.remoteAddress ?? null,
    browser: request?.headers?.['user-agent'] ?? null,
  };
}

@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly passwordRecoveryService: PasswordRecoveryService,
    private readonly captchaService: CaptchaService,
  ) {}

  // OBTENER CAPTCHA (público)
  @Get('captcha')
  @ApiOperation({
    summary: 'Obtener un CAPTCHA aritmético',
    description:
      'Genera un desafío de un solo uso que debe resolverse en el login y en el registro. La respuesta se valida en el backend.',
  })
  @ApiOkResponse({
    description: 'Desafío CAPTCHA generado',
    schema: {
      example: {
        captcha_id: '9f8c2b5a1d4e...',
        imagen: 'data:image/svg+xml;base64,PHN2Zy...',
        expira_en_segundos: 300,
      },
    },
  })
  obtenerCaptcha() {
    return this.captchaService.generar();
  }

  // REGISTRO PÚBLICO DE CLIENTES
  @Post('registro')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar una cuenta pública de cliente',
    description:
      'Crea de forma transaccional el usuario y su cliente relacionado con rol CLIENTE. Valida CAPTCHA, fortaleza de contraseña y duplicados.',
  })
  @ApiCreatedResponse({
    description: 'Cuenta de cliente creada correctamente',
    schema: {
      example: {
        mensaje: 'Cuenta de cliente registrada correctamente',
        usuario: {
          id_usuario: 9,
          nombre: 'María',
          apellido: 'Quispe',
          correo: 'maria.quispe@example.com',
          rol: 'CLIENTE',
        },
        cliente: {
          id_cliente: 7,
          nombre: 'María',
          apellido: 'Quispe',
          ci: '9876543',
          telefono: '71234567',
          direccion: 'Av. América #123',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos, CAPTCHA incorrecto o contraseña débil',
  })
  @ApiConflictResponse({
    description: 'Correo electrónico o CI ya registrados',
  })
  @UsePipes(VALIDACION_LOCAL)
  registrar(@Body() datos: RegistroDto) {
    return this.usuariosService.registrarCliente(datos);
  }

  // INICIAR SESIÓN
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión',
    description:
      'Valida el CAPTCHA en el backend, aplica bloqueo temporal tras 3 intentos fallidos y registra el ingreso en log_acceso.',
  })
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
    description: 'Correo o contraseña incorrectos o cuenta desactivada',
  })
  @ApiBadRequestResponse({
    description: 'Datos de inicio de sesión inválidos o CAPTCHA incorrecto',
  })
  @ApiTooManyRequestsResponse({
    description: 'Cuenta bloqueada temporalmente tras 3 intentos fallidos',
  })
  @UsePipes(VALIDACION_LOCAL)
  iniciarSesion(
    @Body() datos: LoginDto,
    @Req() request: any,
  ) {
    return this.usuariosService.iniciarSesion(
      datos.correo,
      datos.password,
      {
        captcha_id: datos.captcha_id,
        captcha_respuesta: datos.captcha_respuesta,
      },
      obtenerContexto(request),
    );
  }

  // CERRAR SESIÓN
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cerrar sesión y registrar la salida',
  })
  @ApiOkResponse({
    description: 'Sesión cerrada y evento SALIDA registrado',
    schema: {
      example: { mensaje: 'Sesión cerrada correctamente' },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @UseGuards(JwtAuthGuard)
  cerrarSesion(@Req() request: any) {
    return this.usuariosService.cerrarSesion(
      request.user?.sub,
      obtenerContexto(request),
    );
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
    description: 'Token inválido, expirado, contraseña débil o datos inválidos',
  })
  @UsePipes(VALIDACION_LOCAL)
  restablecerPassword(@Body() datos: RestablecerPasswordDto) {
    return this.passwordRecoveryService.restablecerPassword(
      datos.token,
      datos.password,
    );
  }

  // CAMBIAR CONTRASEÑA (AUTENTICADO)
  @Patch('cambiar-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cambiar la contraseña del usuario autenticado',
    description:
      'Solicita la contraseña actual y valida la fortaleza de la nueva contraseña en el backend.',
  })
  @ApiOkResponse({
    description: 'Contraseña actualizada',
    schema: {
      example: { mensaje: 'Contraseña actualizada correctamente' },
    },
  })
  @ApiBadRequestResponse({
    description:
      'Contraseña actual incorrecta, nueva contraseña débil o igual a la actual',
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido' })
  @UseGuards(JwtAuthGuard)
  @UsePipes(VALIDACION_LOCAL)
  cambiarPassword(
    @Body() datos: CambiarPasswordDto,
    @Req() request: any,
  ) {
    return this.usuariosService.cambiarPassword(
      request.user?.sub,
      datos.password_actual,
      datos.password_nueva,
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
