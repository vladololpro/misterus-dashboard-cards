import { BadRequestException, Controller, Get } from '@nestjs/common'
import { DemoService } from './demo.service'

@Controller('api/demo')
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  @Get('bad-request')
  badRequest(): never {
    throw new BadRequestException('Исправьте: передайте корректное тело запроса')
  }

  @Get('internal-error')
  internalError(): never {
    return this.demoService.failDuringFetch()
  }
}
