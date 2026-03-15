import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FlightService } from './flight.service';
import { Flight } from './flight.entity';
import { Price } from './price.entity';

const mockFlightRepo = {
  find: jest.fn(),
};

const mockPriceQueryBuilder = {
  innerJoin: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  getOne: jest.fn(),
};

const mockPriceRepo = {
  createQueryBuilder: jest.fn(() => mockPriceQueryBuilder),
};

describe('FlightService', () => {
  let service: FlightService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FlightService,
        { provide: getRepositoryToken(Flight), useValue: mockFlightRepo },
        { provide: getRepositoryToken(Price), useValue: mockPriceRepo },
      ],
    }).compile();

    service = module.get<FlightService>(FlightService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByAlert', () => {
    it('should return flights for a given alert', async () => {
      const flights = [
        { id: 1, alert_id: 1, origin_iata: 'GRU', destination_iata: 'LIS' },
        { id: 2, alert_id: 1, origin_iata: 'GRU', destination_iata: 'CDG' },
      ];
      mockFlightRepo.find.mockResolvedValue(flights);

      const result = await service.findByAlert(1);

      expect(result).toEqual(flights);
      expect(mockFlightRepo.find).toHaveBeenCalledWith({
        where: { alert_id: 1 },
        order: { departure_date: 'ASC' },
      });
    });
  });

  describe('getBestPrice', () => {
    it('should return the cheapest price for an alert', async () => {
      const price = { id: 1, price: 299.99, currency: 'BRL' };
      mockPriceQueryBuilder.getOne.mockResolvedValue(price);

      const result = await service.getBestPrice(1);

      expect(result).toEqual(price);
      expect(mockPriceQueryBuilder.orderBy).toHaveBeenCalledWith('price.price', 'ASC');
    });

    it('should return null if no prices found', async () => {
      mockPriceQueryBuilder.getOne.mockResolvedValue(null);

      const result = await service.getBestPrice(1);

      expect(result).toBeNull();
    });
  });
});
