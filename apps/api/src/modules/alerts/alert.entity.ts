import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Airport } from '../airports/airport.entity';
import { AlertSchedule } from './alert-schedule.entity';
import { AlertDestination } from './alert-destination.entity';
import { Flight } from '../flights/flight.entity';

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price_limit: number;

  @Column({ type: 'int', default: 1 })
  max_stops: number;

  @Column({ type: 'int', default: 2 })
  search_months_ahead: number;

  @ManyToMany(() => Airport, { eager: true })
  @JoinTable({
    name: 'alert_origins',
    joinColumn: { name: 'alert_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'airport_id', referencedColumnName: 'id' },
  })
  origins: Airport[];

  @OneToMany(() => AlertDestination, (dest) => dest.alert, {
    eager: true,
    cascade: true,
  })
  destinations: AlertDestination[];

  @OneToMany(() => AlertSchedule, (schedule) => schedule.alert, {
    eager: true,
    cascade: true,
  })
  schedules: AlertSchedule[];

  @OneToMany(() => Flight, (flight) => flight.alert)
  flights: Flight[];

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
