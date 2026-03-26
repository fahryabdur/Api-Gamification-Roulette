import { AppConfigModule } from '@common/config/api/config.module';
import { Module } from '@nestjs/common';
import { CommonService } from './common.service';
import { GeneralParameterModule } from 'src/models/general_parameter/general_parameter.module';
import { MSpecialPointModule } from 'src/models/m_special_point/m_special_point.module';

@Module({
  imports: [AppConfigModule, GeneralParameterModule, MSpecialPointModule],
  providers: [CommonService],
  exports: [CommonService],
})
export class CommonServiceModule {}
