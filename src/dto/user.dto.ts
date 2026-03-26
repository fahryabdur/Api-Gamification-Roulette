import { ApiProperty } from '@nestjs/swagger';
import { string } from 'joi';
import { PrizeSetting } from 'src/models/prize_setting/prize_setting.entity';

export class UserUpdateDTO {
  @ApiProperty()
  field: 'picture' | 'email';
  @ApiProperty()
  dataEdit: string;
}

export class SubmitCodeUniqueDTO {
  @ApiProperty()
  code: string;
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    description: 'Files',
  })
  files: Express.Multer.File[];
  @ApiProperty({ required: false })
  type?: number;
}

export class CompleteMissionDTO {
  @ApiProperty({ required: false })
  coupon?: string;
}

export class TopupWinnerDTO {
  @ApiProperty()
  uuid: string;
}

export class PointRedeemDTO {
  @ApiProperty()
  prizeId: string;
  @ApiProperty()
  typeId: number;
  @ApiProperty({ required: false })
  series_number: string;
  @ApiProperty()
  count: number;
  @ApiProperty()
  is_detail: number;
}

export class ListHistoryDTO {
  @ApiProperty({ required: false })
  page: number;
  @ApiProperty({ required: false })
  key?: string;
  @ApiProperty({ required: false })
  status?: number;
  @ApiProperty({ required: false })
  prizeId?: number;
  @ApiProperty({ required: false })
  rowPerPage?: number;
  @ApiProperty({ required: false })
  variantId?: number;
  @ApiProperty({ required: false })
  coupon?: string;
}

export class ImageString {
  @ApiProperty()
  hp: string;
  @ApiProperty()
  text: string;
}

export class WordingShareDTO {
  @ApiProperty({ required: false })
  point: number;
  @ApiProperty({ required: false })
  isMobile: number;
}

export class UserProcessDTO {
  typeId: number;
  prizeId: number;
  user: any;
  point: number;
}

export class IPrizeSetting extends PrizeSetting {}
