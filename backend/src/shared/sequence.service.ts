import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { ClientSession, Model } from 'mongoose'
import { Counter, CounterDocument } from './counter.schema'

@Injectable()
export class SequenceService {
  constructor(@InjectModel(Counter.name) private readonly counterModel: Model<CounterDocument>) {}

  async next(name: string, session?: ClientSession): Promise<number> {
    const opts: Record<string, unknown> = { new: true, upsert: true }
    if (session) opts.session = session
    const doc = await this.counterModel
      .findOneAndUpdate({ name }, { $inc: { seq: 1 } }, opts)
      .lean()
      .exec()
    if (!doc || typeof doc.seq !== 'number') throw new Error(`Failed to allocate sequence: ${name}`)
    return doc.seq
  }

  async ensureAtLeast(name: string, min: number): Promise<void> {
    await this.counterModel
      .updateOne({ name, seq: { $lt: min } }, { $max: { seq: min } }, { upsert: true })
      .exec()
  }
}
