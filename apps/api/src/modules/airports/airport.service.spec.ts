import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AirportService } from './airport.service';
import { Airport } from './airport.entity';

const mockQueryBuilder = {
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
};

const mockRepository = {
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
  findOneBy: jest.fn(),
};

describe('AirportService', () => {
  let service: AirportService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AirportService,
        { provide: getRepositoryToken(Airport), useValue: mockRepository },
      ],
    }).compile();

    service = module.get<AirportService>(AirportService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all airports', async () => {
      const airports = [
        { id: 1, iata_code: 'GRU', name: 'Guarulhos', city: 'Sao Paulo' },
        { id: 2, iata_code: 'GIG', name: 'Galeao', city: 'Rio de Janeiro' },
      ];
      mockQueryBuilder.getMany.mockResolvedValue(airports);

      const result = await service.findAll();

      expect(result).toEqual(airports);
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('airport.iata_code', 'ASC');
    });

    it('should filter by search term', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.findAll('GRU');

      expect(mockQueryBuilder.where).toHaveBeenCalled();
    });

    it('should filter by type national', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.findAll(undefined, 'national');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('airport.is_international = false');
    });
  });

  describe('findById', () => {
    it('should return an airport by id', async () => {
      const airport = { id: 1, iata_code: 'GRU', name: 'Guarulhos' };
      mockRepository.findOneBy.mockResolvedValue(airport);

      const result = await service.findById(1);

      expect(result).toEqual(airport);
      expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });
  });

  describe('findByIataCodes', () => {
    it('should return airports matching iata codes', async () => {
      const airports = [{ id: 1, iata_code: 'GRU' }];
      mockQueryBuilder.getMany.mockResolvedValue(airports);

      const result = await service.findByIataCodes(['GRU']);

      expect(result).toEqual(airports);
      expect(mockQueryBuilder.where).toHaveBeenCalled();
    });
  });
});
