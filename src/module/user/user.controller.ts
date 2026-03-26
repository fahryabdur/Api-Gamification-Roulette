import { User } from '@common/decorators/param.user.decorator';
import JwtAuthGuard from '@common/guards/JwtAuth.guards';
import { TransformInterceptor } from '@common/interceptors/transform.interceptor';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import { UserService } from './user.service';
import {
  CompleteMissionDTO,
  ImageString,
  ListHistoryDTO,
  PointRedeemDTO,
  SubmitCodeUniqueDTO,
  TopupWinnerDTO,
  UserUpdateDTO,
  WordingShareDTO,
} from 'src/dto/user.dto';
import { UserUpdatePipe } from './user.pipe';
import { FilesInterceptor } from '@nestjs/platform-express';
import { multerOptions } from '@common/config/multer';
import { AppId } from '@common/decorators/param.app.decorator';
// import { RateLimiterGuard } from '../rate-limiter/rate-limiter.guard';

@Controller('api/user')
@ApiTags('User')
@ApiSecurity('auth')
@UseInterceptors(TransformInterceptor)
export class UserController {
  constructor(private userService: UserService) {}

  @Get('/me')
  @UseGuards(JwtAuthGuard)
  async getMe(@User() user) {
    return await this.userService.getMe(user);
  }

  @Post('/submitCode')
  @UseInterceptors(FilesInterceptor('files', 15, multerOptions('file')))
  @UseGuards(JwtAuthGuard)
  @ApiBody({
    type: SubmitCodeUniqueDTO,
    description: 'Upload File',
    required: true,
  })
  @ApiConsumes('multipart/form-data')
  async submit(
    @Body() param: SubmitCodeUniqueDTO,
    @UploadedFiles() files: Express.Multer.File[],
    @User() user,
    @Res() response, // ⬅️ ambil response object dari Express
  ) {
    const result = await this.userService.submitCode(param, files, user);

    // Cek statusCode dari result, dan set HTTP status sesuai
    const statusCode = result?.statusCode ?? 200;
    return response.status(statusCode).json(result);
  }

  @Post('/topupWinnerCode')
  @UseGuards(JwtAuthGuard)
  async topupWinner(@Body() body: TopupWinnerDTO, @User() user) {
    return this.userService.topupWinner(body, user);
  }

  @Post('/topupPrizeList/:id')
  @UseGuards(JwtAuthGuard)
  async topupPrizeList(@Param('id') id: number, @User() user) {
    return this.userService.topupPrize(id, user);
  }

  @Post('/pointRedeem')
  @UseGuards(JwtAuthGuard)
  async pointRedeem(@Body() body: PointRedeemDTO, @User() user) {
    return this.userService.pointRedeem(body, user);
  }

  @Get('/listHistory')
  @UseGuards(JwtAuthGuard)
  async listHistory(@Query() body: ListHistoryDTO, @User() user) {
    return this.userService.listHistory(body, user);
  }

  @Get('/listHistory/:id')
  @UseGuards(JwtAuthGuard)
  async detailListHistory(@Param('id') id: number, @User() user) {
    return this.userService.listHistoryDetail(id, user);
  }

  @Get('/updateCountToZero')
  async updateCountToZero() {
    return this.userService.updateCountToZero();
  }

  @Get('/myPoint')
  @UseGuards(JwtAuthGuard)
  async myPoint(@User() user) {
    return this.userService.myPoint(user);
  }

  @Get('/birthday')
  async birthday() {
    return this.userService.birthday();
  }

  @Put('/update')
  @UseGuards(JwtAuthGuard)
  updateUser(@User() user, @Body(UserUpdatePipe) params: UserUpdateDTO) {
    return this.userService.updateUser(params, user);
  }

  //Games
  @Get('/wheel')
  @ApiOperation({ summary: 'Api Untuk Spin Wheel Game' })
  @UseGuards(JwtAuthGuard)
  wheelRand(@User() user) {
    return this.userService.wheelRand(user);
  }

  @Get('/daily/checkin/')
  @UseGuards(JwtAuthGuard)
  dailyCheckIn(@User() user) {
    return this.userService.dailyCheckin(user);
  }

  @Get('/shareMedia')
  @UseGuards(JwtAuthGuard)
  shareMedia(@User() user) {
    return this.userService.shareMedia(user);
  }

  @Get('/wordingShare')
  @UseGuards(JwtAuthGuard)
  wordingShare(@User() user, @Query() param: WordingShareDTO) {
    return this.userService.wordingShare(user, param);
  }

  @Get('/shareCancel')
  @UseGuards(JwtAuthGuard)
  shareCancel(@User() user) {
    return this.userService.cancelShare(user);
  }

  @Post('/dailyMission/:mission')
  @UseGuards(JwtAuthGuard)
  dailyMission(
    @User() user,
    @Param('mission') mission: string,
    @Query() param: CompleteMissionDTO,
  ) {
    return this.userService.tryCompleteMission(user, mission, param);
  }

  @Post('/insertDailyMission')
  @UseGuards(JwtAuthGuard)
  insertDailyMission(@User() user) {
    return this.userService.insertMission(user);
  }

  //End Games

  @Get('/cutoff')
  cutoff() {
    return this.userService.cutoffPoint();
  }
}
