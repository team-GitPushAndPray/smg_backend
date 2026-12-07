import { Module } from '@nestjs/common';
import { IaService } from './ia.service.js';
import { IaController } from './ia.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [IaController],
  providers: [IaService],
  exports: [IaService],
})
export class IaModule {}