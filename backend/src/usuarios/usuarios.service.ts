
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository, DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { Usuario } from './entities/usuario.entity.js';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    private readonly jwtService: JwtService,

    private readonly dataSource: DataSource,
  ) {}

  // BUSCAR USUARIO POR CORREO
  async buscarPorCorreo(correo: string) {
    return this.usuarioRepository.findOne({
      where: {
        correo: correo.trim().toLowerCase(),
      },
    });
  }

  // INICIAR SESIÓN
  async iniciarSesion(correo: string, password: string) {
    const usuario = await this.usuarioRepository
      .createQueryBuilder('usuario')
      .addSelect('usuario.password_hash')
      .where('usuario.correo = :correo', {
        correo: correo.trim().toLowerCase(),
      })
      .getOne();

    if (!usuario || !usuario.password_hash) {
      throw new UnauthorizedException(
        'Correo o contraseña incorrectos',
      );
    }

    const passwordCorrecta = await bcrypt.compare(
      password,
      usuario.password_hash,
    );

    if (!passwordCorrecta) {
      throw new UnauthorizedException(
        'Correo o contraseña incorrectos',
      );
    }

    if (!usuario.activo) {
      throw new UnauthorizedException(
        'La cuenta está desactivada',
      );
    }

    // CONSULTAR EL ROL DEL USUARIO
    const resultado = await this.usuarioRepository.manager.query(
      `
      SELECT CASE
        WHEN EXISTS (
          SELECT 1 FROM administrador
          WHERE id_usuario = $1
        ) THEN 'ADMINISTRADOR'
        WHEN EXISTS (
          SELECT 1 FROM cliente
          WHERE id_usuario = $1
        ) THEN 'CLIENTE'
        ELSE 'SIN_ROL'
      END AS rol
      `,
      [usuario.id_usuario],
    );

    const rol: string = resultado[0].rol;

    if (rol === 'SIN_ROL') {
      throw new UnauthorizedException(
        'El usuario no tiene un rol asignado',
      );
    }

    // GENERAR TOKEN JWT
    const accessToken = await this.jwtService.signAsync({
      sub: usuario.id_usuario,
      correo: usuario.correo,
      rol,
    });

    return {
      mensaje: 'Inicio de sesión exitoso',
      access_token: accessToken,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        rol,
      },
    };
  }

  // CREAR EL ADMINISTRADOR INICIAL
  async crearAdministradorInicial(datos: {
    nombre: string;
    apellido: string;
    correo: string;
    password: string;
  }) {
    const correo = datos.correo.trim().toLowerCase();

    const password_hash = await bcrypt.hash(
      datos.password,
      10,
    );

    return this.dataSource.transaction(async (manager) => {
      const usuarioRepo = manager.getRepository(Usuario);

      // Verificar si ya existe un administrador.
      const administradores = await manager.query(
        'SELECT id_usuario FROM administrador LIMIT 1',
      );

      if (administradores.length > 0) {
        throw new ConflictException(
          'Ya existe un administrador. El registro inicial está cerrado.',
        );
      }

      // Verificar que el correo no esté registrado.
      const existente = await usuarioRepo.findOne({
        where: { correo },
      });

      if (existente) {
        throw new ConflictException(
          'Ya existe un usuario con ese correo electrónico',
        );
      }

      // Crear el usuario.
      const nuevoUsuario = usuarioRepo.create({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo,
        password_hash,
      });

      const usuarioGuardado = await usuarioRepo.save(
        nuevoUsuario,
      );

      // Asignar el rol de administrador.
      await manager.query(
        `INSERT INTO administrador (id_usuario, cargo)
         VALUES ($1, $2)`,
        [
          usuarioGuardado.id_usuario,
          'Administrador del sistema',
        ],
      );

      return {
        mensaje: 'Administrador inicial creado correctamente',
        usuario: {
          id_usuario: usuarioGuardado.id_usuario,
          nombre: usuarioGuardado.nombre,
          apellido: usuarioGuardado.apellido,
          correo: usuarioGuardado.correo,
          rol: 'ADMINISTRADOR',
        },
      };
    });
  }
}
