import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DataSource } from 'typeorm';

@ApiTags('api')
@Controller('api')
export class DatabaseController {
  constructor(private readonly dataSource: DataSource) {}

  @Get('health/db')
  @ApiOperation({
    summary: 'Comprobar la conexión con PostgreSQL',
    description:
      'Ejecuta una consulta contra la base de datos y devuelve el nombre de la base y la hora del servidor.',
  })
  @ApiOkResponse({ description: 'Conexión con PostgreSQL correcta' })
  @ApiServiceUnavailableResponse({
    description: 'No se pudo consultar la base de datos',
  })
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
