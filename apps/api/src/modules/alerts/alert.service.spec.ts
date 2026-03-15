import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AlertService } from './alert.service';
import { Alert } from './alert.entity';
import { AlertDestination } from './alert-destination.entity';
import { AlertSchedule } from './alert-schedule.entity';
import { AirportService } from '../airports/airport.service';
import { Direction } from '../../shared/enums/direction.enum';

const mockAlertRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockDestRepo = {
  create: jest.fn(),
  delete: jest.fn(),
};

const mockScheduleRepo = {
  create: jest.fn(),
  delete: jest.fn(),
};

const mockAirportService = {
  findById: jest.fn(),
};

describe('AlertService', () => {
  let service: AlertService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertService,
        { provide: getRepositoryToken(Alert), useValue: mockAlertRepo },
        { provide: getRepositoryToken(AlertDestination), useValue: mockDestRepo },
        { provide: getRepositoryToken(AlertSchedule), useValue: mockScheduleRepo },
        { provide: AirportService, useValue: mockAirportService },
      ],
    }).compile();

    service = module.get<AlertService>(AlertService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all alerts', async () => {
      const alerts = [{ id: 1, name: 'Weekend deals' }];
      mockAlertRepo.find.mockResolvedValue(alerts);

      const result = await service.findAll();

      expect(result).toEqual(alerts);
      expect(mockAlertRepo.find).toHaveBeenCalledWith({ order: { created_at: 'DESC' } });
    });
  });

  describe('findActive', () => {
    it('should return only active alerts', async () => {
      const alerts = [{ id: 1, name: 'Active alert', is_active: true }];
      mockAlertRepo.find.mockResolvedValue(alerts);

      const result = await service.findActive();

      expect(result).toEqual(alerts);
      expect(mockAlertRepo.find).toHaveBeenCalledWith({
        where: { is_active: true },
        order: { created_at: 'DESC' },
      });
    });
  });

  describe('findById', () => {
    it('should return an alert by id', async () => {
      const alert = { id: 1, name: 'Test alert' };
      mockAlertRepo.findOne.mockResolvedValue(alert);

      const result = await service.findById(1);

      expect(result).toEqual(alert);
    });

    it('should throw NotFoundException if not found', async () => {
      mockAlertRepo.findOne.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow('Alert #999 not found');
    });
  });

  describe('create', () => {
    it('should create a new alert', async () => {
      const airport = { id: 1, iata_code: 'GRU' };
      const dest = { airport_id: 1 };
      const schedule = { direction: Direction.OUTBOUND, day_of_week: 5, time_start: '08:00', time_end: '22:00' };
      const alert = { id: 1, name: 'New alert', origins: [airport], destinations: [dest], schedules: [schedule] };

      mockAirportService.findById.mockResolvedValue(airport);
      mockDestRepo.create.mockReturnValue(dest);
      mockScheduleRepo.create.mockReturnValue(schedule);
      mockAlertRepo.create.mockReturnValue(alert);
      mockAlertRepo.save.mockResolvedValue(alert);

      const result = await service.create({
        name: 'New alert',
        price_limit: 500,
        max_stops: 1,
        origin_ids: [1],
        destinations: [{ airport_id: 1 }],
        schedules: [{ direction: Direction.OUTBOUND, day_of_week: 5, time_start: '08:00', time_end: '22:00' }],
      });

      expect(result).toEqual(alert);
      expect(mockAlertRepo.save).toHaveBeenCalled();
    });
  });

  describe('toggle', () => {
    it('should toggle the alert active state', async () => {
      const alert = { id: 1, is_active: true };
      const toggled = { ...alert, is_active: false };

      mockAlertRepo.findOne.mockResolvedValue(alert);
      mockAlertRepo.save.mockResolvedValue(toggled);

      const result = await service.toggle(1);

      expect(result).toEqual(toggled);
    });
  });

  describe('remove', () => {
    it('should remove an alert', async () => {
      const alert = { id: 1, name: 'Test' };
      mockAlertRepo.findOne.mockResolvedValue(alert);
      mockAlertRepo.remove.mockResolvedValue(alert);

      await service.remove(1);

      expect(mockAlertRepo.remove).toHaveBeenCalledWith(alert);
    });
  });
});
