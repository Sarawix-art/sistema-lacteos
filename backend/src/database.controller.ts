import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

@ApiTags('api')
@Controller('api')
export class DatabaseController {
  constructor(private readonly dataSource: DataSource) {}

  @Get('health/db')
  async checkDatabase() {
    try {
      const result = await this.dataSource.query(`
        SELECT
          current_database() AS database,
          CURRENT_TIMESTAMP AS server_time
      `);

      return {
        success: true,
        message: 'Conexión con PostgreSQL correcta',
        database: result[0].database,
        serverTime: result[0].server_time,
      };
    } catch {
      throw new ServiceUnavailableException(
        'No se pudo consultar la base de datos',
      );
    }
  }
}
