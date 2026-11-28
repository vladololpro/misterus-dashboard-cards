import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common'
import { parseOperationIdPipe } from '../common/parse-id.pipe'
import { OperationsService } from './operations.service'
import { CreateOperationDto, PatchOperationDto, ReplaceOperationDto } from './dto/operation.dto'
import type { Operation } from '../shared/types'

@Controller('api/operations')
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @Get()
  findAll(): Promise<Operation[]> {
    return this.operationsService.findAll()
  }

  @Get(':id')
  async findOne(@Param('id', parseOperationIdPipe) id: number): Promise<Operation> {
    const operation = await this.operationsService.findOne(id)
    if (!operation) throw new NotFoundException('Операция не найдена')
    return operation
  }

  @Post()
  create(@Body() dto: CreateOperationDto): Promise<Operation> {
    return this.operationsService.create(dto)
  }

  @Put(':id')
  async replace(
    @Param('id', parseOperationIdPipe) id: number,
    @Body() dto: ReplaceOperationDto,
  ): Promise<Operation> {
    const operation = await this.operationsService.replace(id, dto)
    if (!operation) throw new NotFoundException('Операция не найдена')
    return operation
  }

  @Patch(':id')
  async update(
    @Param('id', parseOperationIdPipe) id: number,
    @Body() dto: PatchOperationDto,
  ): Promise<Operation> {
    const operation = await this.operationsService.update(id, dto)
    if (!operation) throw new NotFoundException('Операция не найдена')
    return operation
  }
}
