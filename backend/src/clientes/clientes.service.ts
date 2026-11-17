
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import * as bcrypt from 'bcrypt';

import { Cliente } from './entities/cliente.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,

    private readonly dataSource: DataSource,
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
      if (correo && password) {
        const usuarioExistente = await usuarioRepository.findOne({
          where: { correo },
        });

        if (usuarioExistente) {
          throw new ConflictException(
            'Ya existe un usuario con ese correo electrónico',
          );
        }

        const password_hash = await bcrypt.hash(password, 10);

        const nuevoUsuario = usuarioRepository.create({
          nombre: datos.nombre.trim(),
          apellido: datos.apellido.trim(),
          correo,
          password_hash,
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
}
