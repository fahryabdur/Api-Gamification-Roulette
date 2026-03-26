import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { UserMobile } from '../user_mobile/user_mobile.entity';
import { UserRankPeriode } from '../user_rank_periode/user-rank_periode.entity';
import { Users } from '../user/user.entity';
import { History } from '../history/history.entity';
import { MSpecialPoint } from '../m_special_point/m_special_point.entity';
import { Entries } from '../entries/entries.entity';
import { DailyCheckIn } from '../daily-checkin/daily-checkin.entity';
import { DailyMission } from '../daily-mission/daily-mission.entity';

@Entity()
export class TSpecialPoint {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => History, (history) => history.id)
  history: History;
  @Index()
  @Column({ type: 'int', default: null, nullable: true })
  historyId: number;

  @ManyToOne(() => Users, (user) => user.id)
  user: Users;
  @Index()
  @Column({ type: 'int', default: null, nullable: true })
  userId: number;

  @ManyToOne(() => Entries, (entries) => entries.id)
  entries: Entries;
  @Index()
  @Column({ type: 'int', nullable: true, default: null })
  entriesId: number;

  @ManyToOne(() => MSpecialPoint, (MSpecialPoint) => MSpecialPoint.id)
  userSpecial: MSpecialPoint;
  @Column({ default: null, nullable: true })
  userSpecialId: number;

  @ManyToOne(() => DailyCheckIn, (dailyCheckIn) => dailyCheckIn.id)
  dailyCheckIn: DailyCheckIn;
  @Column({ default: null, nullable: true })
  dailyCheckInId: number;

  @ManyToOne(() => DailyMission, (dailyMission) => dailyMission.id)
  dailyMission: DailyMission;
  @Column({ default: null, nullable: true })
  dailyMissionId: number;

  @Column({ type: 'int', width: 11, default: 0, nullable: true })
  point: number;

  @Column({ type: 'smallint', default: 1, comment: '0->in active,1-> active' })
  status: number;

  @Column({ type: 'smallint', default: 0 })
  is_deleted: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'NULL',
    nullable: true,
  })
  deleted_at: string;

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

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updated_at: string;
}
