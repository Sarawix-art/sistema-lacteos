import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
  origin: process.env.FRONTEND_URL,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Sistema Lácteos API')
    .setDescription(
      'API para la gestión de productos, inventario, compras, pedidos, pagos, facturas, clientes y usuarios.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const documentFactory = () =>
    SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('api/docs', app, documentFactory);

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

await bootstrap();
