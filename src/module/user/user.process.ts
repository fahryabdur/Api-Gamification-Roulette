import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { CommonService } from '@common/services/common.service';
import { ScriptConfigService } from '@common/config/script/config.service';
import { CouponDbService } from 'src/db/coupon-db/coupon-db.service';
import { CouponDBModel } from 'src/db/coupon-db/interfaces/model.interface';
import { UserProcessDTO } from 'src/dto/user.dto';

@Processor('redeem')
export class PointRedeemProcess {
  private readonly couponDBModel: CouponDBModel;

  constructor(
    private commonService: CommonService,
    private readonly scriptService: ScriptConfigService,
    private readonly couponDBService: CouponDbService,
  ) {}

  @Process()
  async redeemPoint(job: Job<UserProcessDTO>) {
    return job.data;
  }
}
