
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agencia } from './entities/agencia.entity.js';

@Injectable()
export class AgenciasService {
  constructor(
    @InjectRepository(Agencia)
    private readonly agenciaRepository: Repository<Agencia>,
  ) {}

  async listar() {
    return this.agenciaRepository.find({
      where: { activo: true },
    });
  }

  async buscarPorId(id: number) {
    const agencia = await this.agenciaRepository.findOne({
      where: { id_agencia: id, activo: true },
    });

    if (!agencia) {
      throw new NotFoundException('Agencia no encontrada');
    }

    return agencia;
  }

  async crear(datos: Partial<Agencia>) {
    if (!datos.nombre?.trim()) {
      throw new BadRequestException('El nombre es obligatorio');
    }

    const agencia = this.agenciaRepository.create(datos);
    return this.agenciaRepository.save(agencia);
  }

  async actualizar(id: number, datos: Partial<Agencia>) {
    const agencia = await this.buscarPorId(id);

    Object.assign(agencia, datos);

    return this.agenciaRepository.save(agencia);
  }

  async desactivar(id: number) {
    const agencia = await this.buscarPorId(id);

    agencia.activo = false;

    return this.agenciaRepository.save(agencia);
  }
}
