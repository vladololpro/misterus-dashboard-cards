import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common'
import { parseCardIdPipe } from '../common/parse-id.pipe'
import { CardsService } from './cards.service'
import { CreateCardDto, PatchCardDto, ReplaceCardDto } from './dto/card.dto'
import type { Card } from '../shared/types'

@Controller('api/cards')
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Get()
  findAll(): Promise<Card[]> {
    return this.cardsService.findAll()
  }

  @Get(':id')
  async findOne(@Param('id', parseCardIdPipe) id: number): Promise<Card> {
    const card = await this.cardsService.findOne(id)
    if (!card) throw new NotFoundException('Карта не найдена')
    return card
  }

  @Post()
  create(@Body() dto: CreateCardDto): Promise<Card> {
    return this.cardsService.create(dto)
  }

  @Put(':id')
  async replace(@Param('id', parseCardIdPipe) id: number, @Body() dto: ReplaceCardDto): Promise<Card> {
    const card = await this.cardsService.replace(id, dto)
    if (!card) throw new NotFoundException('Карта не найдена')
    return card
  }

  @Patch(':id')
  async update(@Param('id', parseCardIdPipe) id: number, @Body() dto: PatchCardDto): Promise<Card> {
    const card = await this.cardsService.update(id, dto)
    if (!card) throw new NotFoundException('Карта не найдена')
    return card
  }

  @Post(':id/toggle-block')
  async toggleBlock(@Param('id', parseCardIdPipe) id: number): Promise<Card> {
    const card = await this.cardsService.toggleBlock(id)
    if (!card) throw new NotFoundException('Карта не найдена')
    return card
  }
}
