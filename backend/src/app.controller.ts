import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Mensaje de bienvenida',
    description: 'Endpoint raíz usado como comprobación básica de vida del backend.',
  })
  @ApiOkResponse({ description: 'Mensaje de bienvenida en texto plano' })
  getHello(): string {
    return this.appService.getHello();
  }
}
