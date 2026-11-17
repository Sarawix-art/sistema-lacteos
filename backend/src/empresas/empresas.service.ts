
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Empresa } from './entities/empresa.entity.js';

@Injectable()
export class EmpresasService {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
  ) {}

  async listar() {
    return this.empresaRepository.find({
      where: { activo: true },
    });
  }

  async buscarPorId(id: number) {
    const empresa = await this.empresaRepository.findOne({
      where: { id_empresa: id, activo: true },
    });

    if (!empresa) {
      throw new NotFoundException('Empresa no encontrada');
    }

    return empresa;
  }

  async crear(datos: Partial<Empresa>) {
    if (!datos.nombre?.trim()) {
      throw new BadRequestException('El nombre es obligatorio');
    }

    const empresa = this.empresaRepository.create(datos);
    return this.empresaRepository.save(empresa);
  }

  async actualizar(id: number, datos: Partial<Empresa>) {
    const empresa = await this.buscarPorId(id);

    Object.assign(empresa, datos);

    return this.empresaRepository.save(empresa);
  }

  async desactivar(id: number) {
    const empresa = await this.buscarPorId(id);

    empresa.activo = false;

    return this.empresaRepository.save(empresa);
  }
}
