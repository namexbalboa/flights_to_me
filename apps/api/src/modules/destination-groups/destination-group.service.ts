import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DestinationGroup } from './destination-group.entity';
import { Airport } from '../airports/airport.entity';
import { AirportService } from '../airports/airport.service';
import { CreateDestinationGroupDto } from './dto/create-destination-group.dto';
import { UpdateDestinationGroupDto } from './dto/update-destination-group.dto';

@Injectable()
export class DestinationGroupService {
  constructor(
    @InjectRepository(DestinationGroup)
    private readonly groupRepo: Repository<DestinationGroup>,
    private readonly airportService: AirportService,
  ) {}

  async findAll(): Promise<DestinationGroup[]> {
    return this.groupRepo.find({ order: { name: 'ASC' } });
  }

  async findById(id: number): Promise<DestinationGroup> {
    const group = await this.groupRepo.findOneBy({ id });
    if (!group) throw new NotFoundException(`Group #${id} not found`);
    return group;
  }

  private async resolveAirports(ids: number[]): Promise<Airport[]> {
    const results = await Promise.all(
      ids.map((id) => this.airportService.findById(id)),
    );
    return results.filter((a): a is Airport => a !== null);
  }

  async create(dto: CreateDestinationGroupDto): Promise<DestinationGroup> {
    const airports = await this.resolveAirports(dto.airport_ids);
    const group = this.groupRepo.create({
      name: dto.name,
      description: dto.description,
      icon: dto.icon,
      airports,
    });
    return this.groupRepo.save(group);
  }

  async update(
    id: number,
    dto: UpdateDestinationGroupDto,
  ): Promise<DestinationGroup> {
    const group = await this.findById(id);

    if (dto.name !== undefined) group.name = dto.name;
    if (dto.description !== undefined) group.description = dto.description;
    if (dto.icon !== undefined) group.icon = dto.icon;

    if (dto.airport_ids) {
      group.airports = await this.resolveAirports(dto.airport_ids);
    }

    return this.groupRepo.save(group);
  }

  async remove(id: number): Promise<void> {
    const group = await this.findById(id);
    await this.groupRepo.remove(group);
  }
}
