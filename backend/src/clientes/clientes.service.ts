
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { Cliente } from './entities/cliente.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { PasswordService } from '../usuarios/password.service.js';

const CAMPOS_PERFIL_PROHIBIDOS = [
  'id_cliente',
  'id_usuario',
  'correo',
  'password',
  'password_actual',
  'password_hash',
  'password_nueva',
  'rol',
  'roles',
  'activo',
  'fecha_registro',
  'intentos_fallidos',
  'bloqueado_hasta',
];

type DatosPerfil = Partial<{
  nombre: string;
  apellido: string;
  ci: string | null;
  telefono: string | null;
  direccion: string | null;
}>;

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,

    private readonly dataSource: DataSource,

    private readonly passwordService: PasswordService,
  ) {}

  // LISTAR CLIENTES
  async listar() {
    return this.clienteRepository.find({
      order: { id_cliente: 'ASC' },
    });
  }

  // BUSCAR CLIENTE POR ID
  async buscarPorId(id: number) {
    const cliente = await this.clienteRepository.findOne({
      where: { id_cliente: id },
    });

    if (!cliente) {
      throw new NotFoundException(
        `No se encontró el cliente con ID ${id}`,
      );
    }

    return cliente;
  }

  // BUSCAR CLIENTE POR CI
  async buscarPorCi(ci: string) {
    const cliente = await this.clienteRepository.findOne({
      where: { ci: ci.trim() },
    });

    if (!cliente) {
      throw new NotFoundException(
        'No se encontró un cliente con ese CI',
      );
    }

    return cliente;
  }

  // REGISTRAR CLIENTE CON CUENTA O SIN CUENTA
  async crear(datos: {
    nombre: string;
    apellido: string;
    correo?: string;
    password?: string;
    ci?: string | null;
    telefono?: string | null;
    direccion?: string | null;
  }) {
    if (!datos.nombre?.trim() || !datos.apellido?.trim()) {
      throw new BadRequestException(
        'El nombre y apellido son obligatorios',
      );
    }

    const correo = datos.correo?.trim().toLowerCase() || null;
    const password = datos.password || null;
    const ci = datos.ci?.trim() || null;

    // El correo y la contraseña deben enviarse juntos
    if ((correo && !password) || (!correo && password)) {
      throw new BadRequestException(
        'Para crear una cuenta debe proporcionar correo y contraseña',
      );
    }

    // Validar fortaleza y hashear con bcrypt costo 12 antes de la transacción
    const passwordHash = password
      ? await this.passwordService.hash(password, correo)
      : null;

    return this.dataSource.transaction(async (manager) => {
      const usuarioRepository = manager.getRepository(Usuario);
      const clienteRepository = manager.getRepository(Cliente);

      // Verificar CI duplicado
      if (ci) {
        const clienteExistente = await clienteRepository.findOne({
          where: { ci },
        });

        if (clienteExistente) {
          throw new ConflictException(
            'Ya existe un cliente con ese CI',
          );
        }
      }

      let usuarioGuardado: Usuario | null = null;

      // Si proporciona correo y contraseña, crear cuenta
      if (correo && password && passwordHash) {
        const usuarioExistente = await usuarioRepository.findOne({
          where: { correo },
        });

        if (usuarioExistente) {
          throw new ConflictException(
            'Ya existe un usuario con ese correo electrónico',
          );
        }

        const nuevoUsuario = usuarioRepository.create({
          nombre: datos.nombre.trim(),
          apellido: datos.apellido.trim(),
          correo,
          password_hash: passwordHash,
        });

        usuarioGuardado = await usuarioRepository.save(nuevoUsuario);
      }

      // Crear cliente con o sin usuario
      const nuevoCliente = clienteRepository.create({
        id_usuario: usuarioGuardado?.id_usuario ?? null,
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        ci,
        telefono: datos.telefono?.trim() || null,
        direccion: datos.direccion?.trim() || null,
      });

      const clienteGuardado = await clienteRepository.save(nuevoCliente);

      return {
        mensaje: usuarioGuardado
          ? 'Cliente registrado con cuenta correctamente'
          : 'Cliente registrado sin cuenta correctamente',

        cliente: clienteGuardado,

        cuenta: usuarioGuardado
          ? {
              id_usuario: usuarioGuardado.id_usuario,
              correo: usuarioGuardado.correo,
            }
          : null,
      };
    });
  }

  // ACTUALIZAR CLIENTE
  async actualizar(
    id: number,
    datos: Partial<{
      nombre: string;
      apellido: string;
      ci: string | null;
      telefono: string | null;
      direccion: string | null;
    }>,
  ) {
    const cliente = await this.buscarPorId(id);

    const ci = datos.ci !== undefined
      ? datos.ci?.trim() || null
      : cliente.ci;

    if (ci) {
      const clienteExistente = await this.clienteRepository.findOne({
        where: { ci },
      });

      if (
        clienteExistente &&
        clienteExistente.id_cliente !== id
      ) {
        throw new ConflictException(
          'Ya existe otro cliente con ese CI',
        );
      }
    }

    if (datos.nombre !== undefined) {
      cliente.nombre = datos.nombre.trim();
    }

    if (datos.apellido !== undefined) {
      cliente.apellido = datos.apellido.trim();
    }

    cliente.ci = ci;

    if (datos.telefono !== undefined) {
      cliente.telefono = datos.telefono?.trim() || null;
    }

    if (datos.direccion !== undefined) {
      cliente.direccion = datos.direccion?.trim() || null;
    }

    return this.dataSource.transaction(async (manager) => {
      const clienteGuardado = await manager.save(Cliente, cliente);

      // Si tiene cuenta, actualizar también sus datos de usuario
      if (cliente.id_usuario !== null) {
        await manager.update(
          Usuario,
          { id_usuario: cliente.id_usuario },
          {
            nombre: cliente.nombre,
            apellido: cliente.apellido,
          },
        );
      }

      return clienteGuardado;
    });
  }

  // PERFIL DEL CLIENTE AUTENTICADO (JWT)
  async obtenerMiPerfil(idUsuario: number) {
    const cliente = await this.obtenerClientePorUsuario(idUsuario);
    const usuario = await this.obtenerUsuario(idUsuario);

    return this.construirPerfil(cliente, usuario);
  }

  // ACTUALIZAR EL PERFIL PROPIO (sin rol, correo ni contraseña)
  async actualizarMiPerfil(idUsuario: number, datos: DatosPerfil) {
    const enviados = Object.keys(datos ?? {});

    if (enviados.length === 0) {
      throw new BadRequestException(
        'No se enviaron datos para actualizar el perfil',
      );
    }

    const prohibidos = enviados.filter((campo) =>
      CAMPOS_PERFIL_PROHIBIDOS.includes(campo),
    );

    if (prohibidos.length > 0) {
      throw new BadRequestException(
        `No está permitido modificar desde el perfil: ${prohibidos.join(', ')}`,
      );
    }

    const cliente = await this.obtenerClientePorUsuario(idUsuario);
    const usuario = await this.obtenerUsuario(idUsuario);

    if (datos.nombre !== undefined) {
      const nombre = datos.nombre?.trim();

      if (!nombre) {
        throw new BadRequestException('El nombre no puede estar vacío');
      }

      cliente.nombre = nombre;
    }

    if (datos.apellido !== undefined) {
      const apellido = datos.apellido?.trim();

      if (!apellido) {
        throw new BadRequestException('El apellido no puede estar vacío');
      }

      cliente.apellido = apellido;
    }

    if (datos.ci !== undefined) {
      const ci = datos.ci?.trim() || null;

      if (ci) {
        const clienteExistente = await this.clienteRepository.findOne({
          where: { ci },
        });

        if (
          clienteExistente &&
          clienteExistente.id_cliente !== cliente.id_cliente
        ) {
          throw new ConflictException(
            'Ya existe otro cliente con ese CI',
          );
        }
      }

      cliente.ci = ci;
    }

    if (datos.telefono !== undefined) {
      cliente.telefono = datos.telefono?.trim() || null;
    }

    if (datos.direccion !== undefined) {
      cliente.direccion = datos.direccion?.trim() || null;
    }

    // Los datos de nombre/apellido se sincronizan con la cuenta de usuario.
    usuario.nombre = cliente.nombre;
    usuario.apellido = cliente.apellido;

    return this.dataSource.transaction(async (manager) => {
      const clienteGuardado = await manager.save(Cliente, cliente);

      await manager.update(
        Usuario,
        { id_usuario: usuario.id_usuario },
        {
          nombre: usuario.nombre,
          apellido: usuario.apellido,
        },
      );

      return {
        mensaje: 'Perfil actualizado correctamente',
        ...this.construirPerfil(clienteGuardado, usuario),
      };
    });
  }

  // DESACTIVAR CLIENTE
  async desactivar(id: number) {
    const cliente = await this.buscarPorId(id);

    if (cliente.id_usuario === null) {
      throw new BadRequestException(
        'Este cliente no tiene una cuenta de acceso para desactivar',
      );
    }

    const usuarioRepository = this.dataSource.getRepository(Usuario);

    const usuario = await usuarioRepository.findOne({
      where: { id_usuario: cliente.id_usuario },
    });

    if (!usuario) {
      throw new NotFoundException(
        'No se encontró el usuario asociado al cliente',
      );
    }

    usuario.activo = false;
    await usuarioRepository.save(usuario);

    return {
      mensaje: 'Cuenta del cliente desactivada correctamente',
      id_cliente: cliente.id_cliente,
      id_usuario: cliente.id_usuario,
    };
  }

  // Resuelve el cliente vinculado al usuario autenticado.
  private async obtenerClientePorUsuario(idUsuario: number) {
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
      throw new UnauthorizedException('Token inválido');
    }

    const cliente = await this.clienteRepository.findOne({
      where: { id_usuario: idUsuario },
    });

    if (!cliente) {
      throw new NotFoundException(
        'No existe un cliente asociado a este usuario',
      );
    }

    return cliente;
  }

  private async obtenerUsuario(idUsuario: number) {
    const usuario = await this.dataSource.getRepository(Usuario).findOne({
      where: { id_usuario: idUsuario },
    });

    if (!usuario) {
      throw new NotFoundException(
        'No se encontró el usuario autenticado',
      );
    }

    return usuario;
  }

  // Respuesta de perfil sin exponer hash de contraseña ni datos internos.
  private construirPerfil(cliente: Cliente, usuario: Usuario) {
    return {
      rol: 'CLIENTE',
      cliente: {
        id_cliente: cliente.id_cliente,
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        ci: cliente.ci,
        telefono: cliente.telefono,
        direccion: cliente.direccion,
      },
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        activo: usuario.activo,
        fecha_registro: usuario.fecha_registro,
      },
    };
  }
}
