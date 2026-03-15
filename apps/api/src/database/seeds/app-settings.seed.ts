import { DataSource } from 'typeorm';
import { AppSetting } from '../../modules/settings/app-setting.entity';

export const seedAppSettings = async (dataSource: DataSource) => {
  const repo = dataSource.getRepository(AppSetting);

  const settings = [
    {
      key: 'default_origin_airports',
      value: JSON.stringify(['GRU', 'CGH', 'VCP']),
      description: 'Aeroportos de origem padrao para novos alertas',
    },
    {
      key: 'scraping_interval_minutes',
      value: '30',
      description: 'Intervalo em minutos entre cada busca individual',
    },
  ];

  for (const data of settings) {
    const exists = await repo.findOneBy({ key: data.key });
    if (!exists) {
      await repo.save(repo.create(data));
    }
  }

  console.log(`Seeded ${settings.length} app settings`);
};
