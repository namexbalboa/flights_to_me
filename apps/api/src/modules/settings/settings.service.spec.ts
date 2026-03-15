import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SettingsService } from './settings.service';
import { AppSetting } from './app-setting.entity';

const mockRepository = {
  find: jest.fn(),
  findOneBy: jest.fn(),
  save: jest.fn(),
};

describe('SettingsService', () => {
  let service: SettingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: getRepositoryToken(AppSetting), useValue: mockRepository },
      ],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all settings ordered by key', async () => {
      const settings = [
        { id: 1, key: 'app_name', value: 'Flights' },
        { id: 2, key: 'max_results', value: '50' },
      ];
      mockRepository.find.mockResolvedValue(settings);

      const result = await service.findAll();

      expect(result).toEqual(settings);
      expect(mockRepository.find).toHaveBeenCalledWith({ order: { key: 'ASC' } });
    });
  });

  describe('findByKey', () => {
    it('should return a setting by key', async () => {
      const setting = { id: 1, key: 'app_name', value: 'Flights' };
      mockRepository.findOneBy.mockResolvedValue(setting);

      const result = await service.findByKey('app_name');

      expect(result).toEqual(setting);
      expect(mockRepository.findOneBy).toHaveBeenCalledWith({ key: 'app_name' });
    });

    it('should throw NotFoundException if not found', async () => {
      mockRepository.findOneBy.mockResolvedValue(null);

      await expect(service.findByKey('missing')).rejects.toThrow("Setting 'missing' not found");
    });
  });

  describe('getValue', () => {
    it('should return the value of a setting', async () => {
      mockRepository.findOneBy.mockResolvedValue({ key: 'app_name', value: 'Flights' });

      const result = await service.getValue('app_name');

      expect(result).toBe('Flights');
    });
  });

  describe('getJsonValue', () => {
    it('should return parsed JSON value', async () => {
      mockRepository.findOneBy.mockResolvedValue({
        key: 'config',
        value: '{"enabled":true}',
      });

      const result = await service.getJsonValue<{ enabled: boolean }>('config');

      expect(result).toEqual({ enabled: true });
    });
  });

  describe('update', () => {
    it('should update a setting value', async () => {
      const setting = { id: 1, key: 'app_name', value: 'Old' };
      const updated = { ...setting, value: 'New' };

      mockRepository.findOneBy.mockResolvedValue(setting);
      mockRepository.save.mockResolvedValue(updated);

      const result = await service.update('app_name', 'New');

      expect(result).toEqual(updated);
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });
});
