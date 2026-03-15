import { DataSource } from 'typeorm';
import { Airport } from '../../modules/airports/airport.entity';

export const seedInternationalAirports = async (dataSource: DataSource) => {
  const repo = dataSource.getRepository(Airport);

  const airports = [
    { iata_code: 'EZE', name: 'Ministro Pistarini', city: 'Buenos Aires', country: 'Argentina' },
    { iata_code: 'SCL', name: 'Arturo Merino Benitez', city: 'Santiago', country: 'Chile' },
    { iata_code: 'LIM', name: 'Jorge Chavez', city: 'Lima', country: 'Peru' },
    { iata_code: 'BOG', name: 'El Dorado', city: 'Bogota', country: 'Colombia' },
    { iata_code: 'MVD', name: 'Carrasco', city: 'Montevideu', country: 'Uruguai' },
    { iata_code: 'ASU', name: 'Silvio Pettirossi', city: 'Assuncao', country: 'Paraguai' },
    { iata_code: 'CUZ', name: 'Alejandro Velasco Astete', city: 'Cusco', country: 'Peru' },
    { iata_code: 'CTG', name: 'Rafael Nunez', city: 'Cartagena', country: 'Colombia' },
    { iata_code: 'CUN', name: 'Cancun International', city: 'Cancun', country: 'Mexico' },
    { iata_code: 'MIA', name: 'Miami International', city: 'Miami', country: 'EUA' },
    { iata_code: 'MCO', name: 'Orlando International', city: 'Orlando', country: 'EUA' },
    { iata_code: 'JFK', name: 'John F. Kennedy', city: 'Nova York', country: 'EUA' },
    { iata_code: 'LIS', name: 'Humberto Delgado', city: 'Lisboa', country: 'Portugal' },
    { iata_code: 'OPO', name: 'Francisco Sa Carneiro', city: 'Porto', country: 'Portugal' },
    { iata_code: 'MAD', name: 'Adolfo Suarez Madrid-Barajas', city: 'Madrid', country: 'Espanha' },
    { iata_code: 'BCN', name: 'Josep Tarradellas Barcelona-El Prat', city: 'Barcelona', country: 'Espanha' },
    { iata_code: 'FCO', name: 'Leonardo da Vinci-Fiumicino', city: 'Roma', country: 'Italia' },
    { iata_code: 'CDG', name: 'Charles de Gaulle', city: 'Paris', country: 'Franca' },
    { iata_code: 'AMS', name: 'Schiphol', city: 'Amsterdam', country: 'Holanda' },
    { iata_code: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Irlanda' },
    { iata_code: 'BKK', name: 'Suvarnabhumi', city: 'Bangkok', country: 'Tailandia' },
    { iata_code: 'HND', name: 'Haneda', city: 'Toquio', country: 'Japao' },
    { iata_code: 'ICN', name: 'Incheon', city: 'Seul', country: 'Coreia do Sul' },
    { iata_code: 'DPS', name: 'Ngurah Rai', city: 'Bali', country: 'Indonesia' },
    { iata_code: 'CMB', name: 'Bandaranaike', city: 'Colombo', country: 'Sri Lanka' },
    { iata_code: 'IST', name: 'Istanbul Airport', city: 'Istambul', country: 'Turquia' },
    { iata_code: 'CAI', name: 'Cairo International', city: 'Cairo', country: 'Egito' },
    { iata_code: 'CPT', name: 'Cape Town International', city: 'Cidade do Cabo', country: 'Africa do Sul' },
    { iata_code: 'RAK', name: 'Menara', city: 'Marrakech', country: 'Marrocos' },
    { iata_code: 'TBS', name: 'Shota Rustaveli', city: 'Tbilisi', country: 'Georgia' },
  ];

  for (const data of airports) {
    const exists = await repo.findOneBy({ iata_code: data.iata_code });
    if (!exists) {
      await repo.save(repo.create({ ...data, is_international: true }));
    }
  }

  console.log(`Seeded ${airports.length} international airports`);
};
