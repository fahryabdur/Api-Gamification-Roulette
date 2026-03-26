import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  Index,
} from 'typeorm';
import { Attachment } from '../attachment/attachment.entity';
import { EntriesVariant } from '../entries_variant/entries_variant.entity';
import { Media } from '../media/media.entity';
import { Store } from '../store/store.entity';
import { InvalidReason } from '../invalid_reason/invalid_reason.entity';
import { Winner } from '../winner/winner.entity';
import { History } from '../history/history.entity';
import { UserMobile } from '../user_mobile/user_mobile.entity';
import { Users } from '../user/user.entity';
@Entity()
export class TransactionLimitation {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Index()
  @Column({ generated: 'uuid', type: 'varchar' })
  uuid: string;

  @ManyToOne(() => Users, (user) => user.id)
  user: Users;
  @Index()
  @Column({ default: null, nullable: true })
  userId: number;

  @Column({ type: 'varchar', length: 255, default: '' })
  description: string;

  @Column({ type: 'smallint', default: 1, comment: '0->in active,1-> active' })
  status: number;

  @Index()
  @Column({ type: 'timestamp', nullable: true, default: null })
  rcvd_time: Date;

  @Column({ type: 'smallint', default: 0 })
  is_deleted: number;

  @CreateDateColumn({ type: 'timestamp', default: null, nullable: true })
  deleted_at: string;

  @ManyToOne(() => UserMobile, (user) => user.id)
  deletedBy: UserMobile;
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
