import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DestinationGroupService } from './destination-group.service';
import { DestinationGroup } from './destination-group.entity';
import { AirportService } from '../airports/airport.service';

const mockRepository = {
  find: jest.fn(),
  findOneBy: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockAirportService = {
  findById: jest.fn(),
};

describe('DestinationGroupService', () => {
  let service: DestinationGroupService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DestinationGroupService,
        { provide: getRepositoryToken(DestinationGroup), useValue: mockRepository },
        { provide: AirportService, useValue: mockAirportService },
      ],
    }).compile();

    service = module.get<DestinationGroupService>(DestinationGroupService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all groups ordered by name', async () => {
      const groups = [
        { id: 1, name: 'Europe', airports: [] },
        { id: 2, name: 'South America', airports: [] },
      ];
      mockRepository.find.mockResolvedValue(groups);

      const result = await service.findAll();

      expect(result).toEqual(groups);
      expect(mockRepository.find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
    });
  });

  describe('findById', () => {
    it('should return a group by id', async () => {
      const group = { id: 1, name: 'Europe', airports: [] };
      mockRepository.findOneBy.mockResolvedValue(group);

      const result = await service.findById(1);

      expect(result).toEqual(group);
    });

    it('should throw NotFoundException if not found', async () => {
      mockRepository.findOneBy.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow('Group #999 not found');
    });
  });

  describe('create', () => {
    it('should create a new destination group', async () => {
      const airport = { id: 1, iata_code: 'GRU' };
      const group = { id: 1, name: 'Test Group', airports: [airport] };

      mockAirportService.findById.mockResolvedValue(airport);
      mockRepository.create.mockReturnValue(group);
      mockRepository.save.mockResolvedValue(group);

      const result = await service.create({
        name: 'Test Group',
        airport_ids: [1],
      });

      expect(result).toEqual(group);
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a group', async () => {
      const group = { id: 1, name: 'Europe' };
      mockRepository.findOneBy.mockResolvedValue(group);
      mockRepository.remove.mockResolvedValue(group);

      await service.remove(1);

      expect(mockRepository.remove).toHaveBeenCalledWith(group);
    });
  });
});
