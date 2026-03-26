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
import { DailyMission } from '../daily-mission/daily-mission.entity';
@Entity()
export class MasterDailyMission {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'int2', default: null, nullable: true })
  day_number: number;

  @Column({ type: 'int2', default: null, nullable: true })
  month: number;

  @Column({ type: 'varchar', length: '5', default: '', nullable: true })
  year: string;

  @Column({ type: 'varchar', length: 255, nullable: true, default: '' })
  description: string;

  @Column({ type: 'varchar', default: '', nullable: true, length: 50 })
  mission_type: string; // 'SUBMIT_CODE', 'VISIT_SOCIAL', etc

  @Column({ type: 'int2', default: 0, nullable: true })
  reward_points: number;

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

  @OneToMany(
    () => DailyMission,
    (dailyMission) => dailyMission.masterDailyMission,
  )
  dailiesMission: DailyMission[];
  dailyMission: DailyMission;

  @Column({ type: 'varchar', length: 255, default: '/' })
  url: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  message_title: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  message_body: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  message_footer: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  message_button: string;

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
