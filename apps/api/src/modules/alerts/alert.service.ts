import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './alert.entity';
import { AlertDestination } from './alert-destination.entity';
import { AlertSchedule } from './alert-schedule.entity';
import { Airport } from '../airports/airport.entity';
import { AirportService } from '../airports/airport.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

@Injectable()
export class AlertService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepo: Repository<Alert>,
    @InjectRepository(AlertDestination)
    private readonly destRepo: Repository<AlertDestination>,
    @InjectRepository(AlertSchedule)
    private readonly scheduleRepo: Repository<AlertSchedule>,
    private readonly airportService: AirportService,
  ) {}

  private async resolveOrigins(ids: number[]): Promise<Airport[]> {
    const results = await Promise.all(
      ids.map((id) => this.airportService.findById(id)),
    );
    return results.filter((a): a is Airport => a !== null);
  }

  async findAll(): Promise<Alert[]> {
    return this.alertRepo.find({ order: { created_at: 'DESC' } });
  }

  async findActive(): Promise<Alert[]> {
    return this.alertRepo.find({
      where: { is_active: true },
      order: { created_at: 'DESC' },
    });
  }

  async findById(id: number): Promise<Alert> {
    const alert = await this.alertRepo.findOne({
      where: { id },
      relations: ['flights', 'flights.prices'],
    });
    if (!alert) throw new NotFoundException(`Alert #${id} not found`);
    return alert;
  }

  async create(dto: CreateAlertDto): Promise<Alert> {
    const origins = await this.resolveOrigins(dto.origin_ids);

    const destinations = dto.destinations.map((d) =>
      this.destRepo.create({
        airport_id: d.airport_id ?? undefined,
        group_id: d.group_id ?? undefined,
      }),
    );

    const schedules = dto.schedules.map((s) =>
      this.scheduleRepo.create({
        direction: s.direction,
        day_of_week: s.day_of_week,
        time_start: s.time_start,
        time_end: s.time_end,
      }),
    );

    const alert = this.alertRepo.create({
      name: dto.name,
      price_limit: dto.price_limit,
      max_stops: dto.max_stops,
      origins,
      destinations,
      schedules,
    });

    return this.alertRepo.save(alert);
  }

  async update(id: number, dto: UpdateAlertDto): Promise<Alert> {
    const alert = await this.findById(id);

    if (dto.name !== undefined) alert.name = dto.name;
    if (dto.price_limit !== undefined) alert.price_limit = dto.price_limit;
    if (dto.max_stops !== undefined) alert.max_stops = dto.max_stops;

    if (dto.origin_ids) {
      alert.origins = await this.resolveOrigins(dto.origin_ids);
    }

    if (dto.destinations) {
      await this.destRepo.delete({ alert_id: id });
      alert.destinations = dto.destinations.map((d) =>
        this.destRepo.create({
          alert_id: id,
          airport_id: d.airport_id ?? undefined,
          group_id: d.group_id ?? undefined,
        }),
      );
    }

    if (dto.schedules) {
      await this.scheduleRepo.delete({ alert_id: id });
      alert.schedules = dto.schedules.map((s) =>
        this.scheduleRepo.create({
          alert_id: id,
          direction: s.direction,
          day_of_week: s.day_of_week,
          time_start: s.time_start,
          time_end: s.time_end,
        }),
      );
    }

    return this.alertRepo.save(alert);
  }

  async toggle(id: number): Promise<Alert> {
    const alert = await this.findById(id);
    alert.is_active = !alert.is_active;
    return this.alertRepo.save(alert);
  }

  async remove(id: number): Promise<void> {
    const alert = await this.findById(id);
    await this.alertRepo.remove(alert);
  }
}
