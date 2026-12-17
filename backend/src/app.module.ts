
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseController } from './database.controller.js';
import { ProductosModule } from './productos/productos.module.js';
import { ClientesModule } from './clientes/clientes.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { EmpresasModule } from './empresas/empresas.module.js';
import { AgenciasModule } from './agencias/agencias.module.js';
import { PresentacionesModule } from './presentaciones/presentaciones.module.js';
import { ComprasModule } from './compras/compras.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { PagosModule } from './pagos/pagos.module.js';
import { FacturasModule } from './facturas/facturas.module.js';
import { LogsModule } from './logs/logs.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.getOrThrow<string>('DB_PORT')),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_DATABASE'),
        ssl: config.get<string>('DB_SSL') === 'true'
        ? { rejectUnauthorized: false }
        : false,
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    // Módulo para gestionar productos
    ProductosModule,

    ClientesModule,

    UsuariosModule,

    InventarioModule,

    EmpresasModule,

    AgenciasModule,

    PresentacionesModule,

    ComprasModule,

    PedidosModule,

    PagosModule,

    FacturasModule,

    LogsModule,
  ],
  controllers: [AppController, DatabaseController],
  providers: [AppService],
})
export class AppModule {}
