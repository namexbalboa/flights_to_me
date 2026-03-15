import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Alert } from '../alerts/alert.entity';
import { Price } from './price.entity';
import { Direction } from '../../shared/enums/direction.enum';

@Entity('flights')
export class Flight {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Alert, (alert) => alert.flights, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert;

  @Column()
  alert_id: number;

  @Column({ type: 'varchar', length: 3 })
  origin_iata: string;

  @Column({ type: 'varchar', length: 3 })
  destination_iata: string;

  @Column({ type: 'date' })
  departure_date: string;

  @Column({ type: 'time' })
  departure_time: string;

  @Column({ type: 'time' })
  arrival_time: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  airline: string;

  @Column({ type: 'int', default: 0 })
  stops: number;

  @Column({ type: 'enum', enum: Direction })
  direction: Direction;

  @OneToMany(() => Price, (price) => price.flight, { eager: true, cascade: true })
  prices: Price[];

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
