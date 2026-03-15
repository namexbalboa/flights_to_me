import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Alert } from '../alerts/alert.entity';
import { ScrapingStatus } from '../../shared/enums/scraping-status.enum';

@Entity('scraping_logs')
export class ScrapingLog {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Alert, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'alert_id' })
  alert: Alert;

  @Column({ nullable: true })
  alert_id: number;

  @Column({ type: 'varchar', length: 50 })
  source: string;

  @Column({ type: 'enum', enum: ScrapingStatus })
  status: ScrapingStatus;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'int', default: 0 })
  duration_ms: number;

  @Column({ type: 'int', default: 0 })
  flights_found: number;

  @Column({ type: 'timestamp' })
  executed_at: Date;

  @CreateDateColumn()
  created_at: Date;
}
