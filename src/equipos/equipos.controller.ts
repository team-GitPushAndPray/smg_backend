import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, Req, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { EquiposService } from './equipos.service.js';
import { FiltrosEquiposDto, CreateEquipoDto, UpdateEquipoDto, UpdateHorasEquipoDto,UpdateEstadoEquipoDto } from './dto/index.js';
import { Modulo } from '../auth/decorators/modulo.decorator.js';
import { ParseImagesPipe } from '../common/pipes/parse-images.pipe.js';

@Modulo('MAQUINAS')
@Controller('equipos')
export class EquiposController {
  constructor(private readonly equiposService: EquiposService) {}

  @Get()
  findAll(@Query() filtros: FiltrosEquiposDto) {
    return this.equiposService.findAllPrivado(filtros);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.equiposService.findOnePrivado(id);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Post()
  create(@Body() createEquipoDto: CreateEquipoDto) {
    return this.equiposService.create(createEquipoDto);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEquipoDto: UpdateEquipoDto,
    @Req() req: { user: { id?: number; sub?: number } },
  ) {
    const usuarioId = Number(req.user.id ?? req.user.sub);
    return this.equiposService.update(id, updateEquipoDto, usuarioId);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Patch(':id/horas')
  actualizarHoras(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHorasEquipoDto,
  ) {
    return this.equiposService.actualizarHoras(id, dto.horasMotorActual);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Patch(':id/foto')
  @UseInterceptors(FilesInterceptor('foto', 1, { storage: memoryStorage() }))
  subirFoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles(
      new ParseImagesPipe({ min: 1, max: 1, maxSizeBytes: 4 * 1024 * 1024 }),
    )
    fotos: Express.Multer.File[],
  ) {
    return this.equiposService.subirFoto(id, fotos[0]);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEstadoEquipoDto,
  ) {
    return this.equiposService.cambiarEstado(id, dto.estado);
  }

  @Modulo('MAQUINAS', { editar: true })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  darDeBaja(@Param('id', ParseIntPipe) id: number) {
    return this.equiposService.darDeBaja(id);
  }

}