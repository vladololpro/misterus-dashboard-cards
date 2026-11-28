import { Injectable } from '@nestjs/common'
import { InternalOperationError } from '../common/internal-operation.error'

@Injectable()
export class DemoService {
  failDuringFetch(): never {
    throw new InternalOperationError('демонстрационный запрос')
  }
}
