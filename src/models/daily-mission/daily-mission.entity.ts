import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Unique,
  Index,
} from 'typeorm';
import { Users } from '../user/user.entity';
import { MasterDailyMission } from '../master-daily-mission/master-daily-mission.entity';

@Entity()
@Unique('dailyMission', ['userId', 'checkInDate'])
export class DailyMission {
  @PrimaryGeneratedColumn('increment')
  id: number;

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

  @Column({ type: 'varchar', length: 2, nullable: true, default: '' })
  month: string;

  @Column({ type: 'varchar', length: 4, nullable: true, default: '' })
  year: string;

  @ManyToOne(() => Users, (user) => user.id)
  user: Users;
  @Column({ default: null, nullable: true })
  userId: number;

  @ManyToOne(
    () => MasterDailyMission,
    (masterDailyMission) => masterDailyMission.id,
  )
  masterDailyMission: MasterDailyMission;
  @Column({ default: null, nullable: true })
  masterDailyMissionId: number;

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

  @Column({ type: 'date', default: null, nullable: true })
  checkInDate: string;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updated_at: string;
}
