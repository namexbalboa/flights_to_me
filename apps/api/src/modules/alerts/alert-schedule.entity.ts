import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Alert } from './alert.entity';
import { Direction } from '../../shared/enums/direction.enum';

@Entity('alert_schedules')
export class AlertSchedule {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Alert, (alert) => alert.schedules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert;

  @Column()
  alert_id: number;

  @Column({ type: 'enum', enum: Direction })
  direction: Direction;

  @Column({ type: 'int' })
  day_of_week: number;

  @Column({ type: 'time' })
  time_start: string;

  @Column({ type: 'time' })
  time_end: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
