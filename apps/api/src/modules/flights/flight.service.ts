import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Flight } from './flight.entity';
import { Price } from './price.entity';

@Injectable()
export class FlightService {
  constructor(
    @InjectRepository(Flight)
    private readonly flightRepo: Repository<Flight>,
    @InjectRepository(Price)
    private readonly priceRepo: Repository<Price>,
  ) {}

  async findByAlert(alertId: number): Promise<Flight[]> {
    return this.flightRepo.find({
      where: { alert_id: alertId },
      order: { departure_date: 'ASC' },
    });
  }

  async getBestPrice(alertId: number) {
    const result = await this.priceRepo
      .createQueryBuilder('price')
      .innerJoin('price.flight', 'flight')
      .where('flight.alert_id = :alertId', { alertId })
      .orderBy('price.price', 'ASC')
      .limit(1)
      .getOne();

    return result ?? null;
  }
}
