import { DataSource } from 'typeorm';
import { Airport } from '../../modules/airports/airport.entity';

export const seedNationalAirports = async (dataSource: DataSource) => {
  const repo = dataSource.getRepository(Airport);

  const airports = [
    { iata_code: 'GRU', name: 'Guarulhos International', city: 'Sao Paulo', country: 'Brasil' },
    { iata_code: 'CGH', name: 'Congonhas', city: 'Sao Paulo', country: 'Brasil' },
    { iata_code: 'VCP', name: 'Viracopos', city: 'Campinas', country: 'Brasil' },
    { iata_code: 'GIG', name: 'Galeao', city: 'Rio de Janeiro', country: 'Brasil' },
    { iata_code: 'SDU', name: 'Santos Dumont', city: 'Rio de Janeiro', country: 'Brasil' },
    { iata_code: 'BSB', name: 'Presidente Juscelino Kubitschek', city: 'Brasilia', country: 'Brasil' },
    { iata_code: 'CNF', name: 'Confins', city: 'Belo Horizonte', country: 'Brasil' },
    { iata_code: 'SSA', name: 'Deputado Luis Eduardo Magalhaes', city: 'Salvador', country: 'Brasil' },
    { iata_code: 'REC', name: 'Guararapes', city: 'Recife', country: 'Brasil' },
    { iata_code: 'FOR', name: 'Pinto Martins', city: 'Fortaleza', country: 'Brasil' },
    { iata_code: 'POA', name: 'Salgado Filho', city: 'Porto Alegre', country: 'Brasil' },
    { iata_code: 'CWB', name: 'Afonso Pena', city: 'Curitiba', country: 'Brasil' },
    { iata_code: 'FLN', name: 'Hercilio Luz', city: 'Florianopolis', country: 'Brasil' },
    { iata_code: 'NAT', name: 'Augusto Severo', city: 'Natal', country: 'Brasil' },
    { iata_code: 'MCZ', name: 'Zumbi dos Palmares', city: 'Maceio', country: 'Brasil' },
    { iata_code: 'BEL', name: 'Val de Cans', city: 'Belem', country: 'Brasil' },
    { iata_code: 'MAO', name: 'Eduardo Gomes', city: 'Manaus', country: 'Brasil' },
    { iata_code: 'VIX', name: 'Eurico de Aguiar Salles', city: 'Vitoria', country: 'Brasil' },
    { iata_code: 'CGB', name: 'Marechal Rondon', city: 'Cuiaba', country: 'Brasil' },
    { iata_code: 'GYN', name: 'Santa Genoveva', city: 'Goiania', country: 'Brasil' },
    { iata_code: 'XAP', name: 'Serafin Enoss Bertaso', city: 'Chapeco', country: 'Brasil' },
    { iata_code: 'IGU', name: 'Cataratas', city: 'Foz do Iguacu', country: 'Brasil' },
    { iata_code: 'JPA', name: 'Presidente Castro Pinto', city: 'Joao Pessoa', country: 'Brasil' },
    { iata_code: 'AJU', name: 'Santa Maria', city: 'Aracaju', country: 'Brasil' },
    { iata_code: 'SLZ', name: 'Marechal Cunha Machado', city: 'Sao Luis', country: 'Brasil' },
    { iata_code: 'THE', name: 'Senador Petronio Portella', city: 'Teresina', country: 'Brasil' },
  ];

  for (const data of airports) {
    const exists = await repo.findOneBy({ iata_code: data.iata_code });
    if (!exists) {
      await repo.save(repo.create({ ...data, is_international: false }));
    }
  }

  console.log(`Seeded ${airports.length} national airports`);
};
