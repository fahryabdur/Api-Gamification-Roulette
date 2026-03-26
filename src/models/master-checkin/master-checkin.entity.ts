import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { Users } from '../user/user.entity';
import { DailyCheckIn } from '../daily-checkin/daily-checkin.entity';
@Entity()
export class MasterCheckIn {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'varchar', length: 255, default: '', nullable: true })
  desc: string;

  @Column({ type: 'varchar', length: 255, default: '', nullable: true })
  icon: string;

  @Column({ type: 'int', default: 0 })
  point: number;

  @Column({ type: 'int', default: 0 })
  iso_week: number;

  @Column({ type: 'smallint', width: 4 })
  status: number;

  @Column({ type: 'smallint', default: 0 })
  is_deleted: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'NULL',
    nullable: true,
  })
  deleted_at: string;

  @OneToMany(() => DailyCheckIn, (dailyCheckIn) => dailyCheckIn.masterCheckin)
  dailiesCheckIn: DailyCheckIn[];
  dailyCheckIn: DailyCheckIn;

  @ManyToOne(() => Users, (user) => user.id)
  createdBy: Users;
  @Column({ default: null, nullable: true })
  createdById: number;

  @ManyToOne(() => Users, (user) => user.id)
  updatedBy: Users;
  @Column({ default: null, nullable: true })
  updatedById: number;

  @ManyToOne(() => Users, (user) => user.id)
  deletedBy: Users;
  @Column({ default: null, nullable: true })
  deletedById: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  created_at: string;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updated_at: string;
}
