import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Alert } from './alert.entity';
import { Airport } from '../airports/airport.entity';
import { DestinationGroup } from '../destination-groups/destination-group.entity';

@Entity('alert_destinations')
export class AlertDestination {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Alert, (alert) => alert.destinations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert;

  @Column({ nullable: true })
  alert_id: number;

  @ManyToOne(() => Airport, { eager: true, nullable: true })
  @JoinColumn({ name: 'airport_id' })
  airport: Airport;

  @Column({ nullable: true })
  airport_id: number;

  @ManyToOne(() => DestinationGroup, { eager: true, nullable: true })
  @JoinColumn({ name: 'group_id' })
  group: DestinationGroup;

  @Column({ nullable: true })
  group_id: number;
}
