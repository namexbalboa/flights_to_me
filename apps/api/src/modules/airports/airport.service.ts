import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Airport } from './airport.entity';

@Injectable()
export class AirportService {
  constructor(
    @InjectRepository(Airport)
    private readonly airportRepo: Repository<Airport>,
  ) {}

  async findAll(search?: string, type?: string): Promise<Airport[]> {
    const qb = this.airportRepo.createQueryBuilder('airport');

    if (search) {
      const term = `%${search.toUpperCase()}%`;
      qb.where(
        'UPPER(airport.iata_code) LIKE :term OR UPPER(airport.city) LIKE :term OR UPPER(airport.name) LIKE :term',
        { term },
      );
    }

    if (type === 'national') {
      qb.andWhere('airport.is_international = false');
    } else if (type === 'international') {
      qb.andWhere('airport.is_international = true');
    }

    qb.orderBy('airport.iata_code', 'ASC');
    return qb.getMany();
  }

  async findByIataCodes(codes: string[]): Promise<Airport[]> {
    return this.airportRepo
      .createQueryBuilder('airport')
      .where('airport.iata_code IN (:...codes)', { codes })
      .getMany();
  }

  async findById(id: number): Promise<Airport | null> {
    return this.airportRepo.findOneBy({ id });
  }
}
