import { AppConfigModule } from '@common/config/api/config.module';
import { CommonServiceModule } from '@common/services/common.module';
import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UsersModule as UsersDbModule } from 'src/models/user/user.module';
import { PeriodeModule } from 'src/models/periode/periode.module';
import { WhiteListModule } from 'src/models/white_list/white_list.module';
import { ScriptConfigModule } from '@common/config/script/config.module';
import { MainDbConfigModule } from '@common/config/db/config.module';
import { EntriesModule } from 'src/models/entries/entries.module';
import { CouponDbModule } from 'src/db/coupon-db/coupon-db.module';
import { CouponVariantModule } from 'src/models/coupon_variant/coupon_variant.module';
import { PrizeModule } from 'src/models/prize/prize.module';
import { WinnerModule } from 'src/models/winner/winner.module';
import { HistoryModule } from 'src/models/history/history.module';
import { PointDbModule } from 'src/db/point-db/point-db.module';
import { CouponModule } from 'src/models/coupon/coupon.module';
import { NotificationModule } from 'src/models/notification/notification.module';
import { ScriptModule } from 'src/models/script/script.module';
import { HistoryDetailModule } from 'src/models/history_detail/history_detail.module';
import { VoucherModule } from 'src/models/eVoucher/eVoucher.module';
import { UserRankModule } from 'src/models/user_rank/user-rank.module';
import { UserRankPeriodeModule } from 'src/models/user_rank_periode/user-rank_periode.module';
import { PointRedeemProcess } from './user.process';
import { BullModule } from '@nestjs/bull';
import { PrizeSettingModule } from 'src/models/prize_setting/prize_setting.module';
import { AllocationModule } from 'src/models/allocation/allocation.module';
import { BlackListModule } from 'src/models/black_list/black_list.module';
import { RateLimiterModule } from '../rate-limiter/rate-limiter.module';
import { MSpecialPointModule } from 'src/models/m_special_point/m_special_point.module';
import { TSpecialPointModule } from 'src/models/t_special_point/t_special_point.module';
import { TransactionLimitationModule } from 'src/models/transaction_limitation/transaction_limitation.module';
import { PrizeDetailModule } from 'src/models/prize_detail/prize_detail.module';
import { LotteryGlobalModule } from 'src/models/lottery-global/lottery-global.module';
import { LotteryUserModule } from 'src/models/lottery-user/lottery-user.module';
import { MasterCheckInModule } from 'src/models/master-checkin/master-checkin.module';
import { DailyCheckInModule } from 'src/models/daily-checkin/daily-checkin.module';
import { ThrottleDbModule } from 'src/db/throttle-db/rate-limit-db.module';
import { LoginSessionModule } from 'src/models/login_session/login_session.module';
import { DailyMissionModule } from 'src/models/daily-mission/daily-mission.module';
import { MasterDailyMissionModule } from 'src/models/master-daily-mission/master-daily-mission.module';
import { MysteryBoxModule } from 'src/models/mystery-box/mystery-box.module';
import { PrizeScheduleModule } from 'src/models/prize-schedule/prize-schedule.module';
import { PrizeSubmitModule } from 'src/models/prize-submit/prize-submit.module';
import { PrizeSubmitCategoryModule } from 'src/models/prize-submit-category/prize-submit-category.module';
@Module({
  controllers: [UserController],
  providers: [UserService, PointRedeemProcess],
  imports: [
    UsersDbModule,
    CommonServiceModule,
    AppConfigModule,
    PeriodeModule,
    WhiteListModule,
    ScriptConfigModule,
    MainDbConfigModule,
    EntriesModule,
    CouponDbModule,
    CouponVariantModule,
    PointDbModule,
    PrizeModule,
    WinnerModule,
    HistoryModule,
    CouponModule,
    NotificationModule,
    ScriptModule,
    HistoryDetailModule,
    VoucherModule,
    UserRankModule,
    UserRankPeriodeModule,
    AllocationModule,
    BlackListModule,
    PrizeSettingModule,
    RateLimiterModule,
    MSpecialPointModule,
    TSpecialPointModule,
    TransactionLimitationModule,
    PrizeDetailModule,
    LotteryGlobalModule,
    LotteryUserModule,
    MasterCheckInModule,
    DailyCheckInModule,
    ThrottleDbModule,
    LoginSessionModule,
    MasterCheckInModule,
    DailyCheckInModule,
    DailyMissionModule,
    MasterDailyMissionModule,
    MysteryBoxModule,
    PrizeScheduleModule,
    PrizeSubmitModule,
    PrizeSubmitCategoryModule,
    BullModule.registerQueue({ name: 'redeem' }),
  ],
  exports: [UserService],
})
export class UserModule {}
