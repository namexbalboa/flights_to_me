import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppSetting } from './app-setting.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(AppSetting)
    private readonly settingRepo: Repository<AppSetting>,
  ) {}

  async findAll(): Promise<AppSetting[]> {
    return this.settingRepo.find({ order: { key: 'ASC' } });
  }

  async findByKey(key: string): Promise<AppSetting> {
    const setting = await this.settingRepo.findOneBy({ key });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    return setting;
  }

  async getValue(key: string): Promise<string> {
    const setting = await this.findByKey(key);
    return setting.value;
  }

  async getJsonValue<T>(key: string): Promise<T> {
    const value = await this.getValue(key);
    return JSON.parse(value) as T;
  }

  async update(key: string, value: string): Promise<AppSetting> {
    const setting = await this.findByKey(key);
    setting.value = value;
    return this.settingRepo.save(setting);
  }
}
