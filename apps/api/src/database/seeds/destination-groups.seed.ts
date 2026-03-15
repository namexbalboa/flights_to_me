import { DataSource } from 'typeorm';
import { DestinationGroup } from '../../modules/destination-groups/destination-group.entity';
import { Airport } from '../../modules/airports/airport.entity';

interface GroupDef {
  name: string;
  description: string;
  icon: string;
  iata_codes: string[];
}

const GROUPS: GroupDef[] = [
  {
    name: 'Praias do Nordeste',
    description: 'Destinos de praia no litoral nordestino brasileiro',
    icon: 'beach',
    iata_codes: ['SSA', 'REC', 'FOR', 'NAT', 'MCZ', 'JPA', 'AJU', 'SLZ'],
  },
  {
    name: 'Capitais do Sudeste',
    description: 'Principais capitais da regiao sudeste',
    icon: 'city',
    iata_codes: ['GIG', 'SDU', 'CNF', 'VIX'],
  },
  {
    name: 'Sul do Brasil',
    description: 'Destinos no sul do pais',
    icon: 'mountain',
    iata_codes: ['POA', 'CWB', 'FLN', 'IGU'],
  },
  {
    name: 'Vizinhos Baratos',
    description: 'Paises vizinhos com passagens acessiveis',
    icon: 'plane',
    iata_codes: ['EZE', 'SCL', 'MVD', 'ASU', 'LIM', 'BOG'],
  },
  {
    name: 'Colombia Completa',
    description: 'Principais destinos na Colombia',
    icon: 'coffee',
    iata_codes: ['BOG', 'CTG'],
  },
  {
    name: 'Europa Portuguesa',
    description: 'Destinos em Portugal (voos diretos do Brasil)',
    icon: 'flag',
    iata_codes: ['LIS', 'OPO'],
  },
  {
    name: 'Europa Classica',
    description: 'Capitais europeias mais procuradas',
    icon: 'landmark',
    iata_codes: ['LIS', 'OPO', 'MAD', 'BCN', 'FCO', 'CDG', 'AMS', 'DUB', 'IST'],
  },
  {
    name: 'EUA Turistico',
    description: 'Destinos mais populares nos Estados Unidos',
    icon: 'star',
    iata_codes: ['MIA', 'MCO', 'JFK'],
  },
  {
    name: 'Asia Barata',
    description: 'Destinos asiaticos com bom custo-beneficio',
    icon: 'temple',
    iata_codes: ['BKK', 'DPS', 'CMB'],
  },
  {
    name: 'Caribe e Mexico',
    description: 'Destinos de praia no Caribe e Mexico',
    icon: 'palm',
    iata_codes: ['CUN', 'CTG'],
  },
  {
    name: 'Africa Acessivel',
    description: 'Destinos africanos com voos acessiveis',
    icon: 'globe',
    iata_codes: ['CPT', 'CAI', 'RAK'],
  },
  {
    name: 'Norte do Brasil',
    description: 'Amazonia e destinos no norte',
    icon: 'leaf',
    iata_codes: ['BEL', 'MAO'],
  },
];

export const seedDestinationGroups = async (dataSource: DataSource) => {
  const groupRepo = dataSource.getRepository(DestinationGroup);
  const airportRepo = dataSource.getRepository(Airport);

  for (const def of GROUPS) {
    const exists = await groupRepo.findOneBy({ name: def.name });
    if (exists) continue;

    const airports = await airportRepo
      .createQueryBuilder('a')
      .where('a.iata_code IN (:...codes)', { codes: def.iata_codes })
      .getMany();

    const group = groupRepo.create({
      name: def.name,
      description: def.description,
      icon: def.icon,
      airports,
    });

    await groupRepo.save(group);
  }

  console.log(`Seeded ${GROUPS.length} destination groups`);
};
