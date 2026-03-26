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
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  GetCityDTO,
  ListUserRankDTO,
  MasterDTO,
  PaginateDTO,
  PrizeDTO,
} from 'src/dto/master.dto';
import { MasterService } from './master.service';
@ApiSecurity('auth')
@ApiTags('Master')
@Controller('api/master')
@UseInterceptors(TransformInterceptor)
export class MasterController {
  constructor(private masterService: MasterService) {}

  @Get('/faq')
  async faq(@Query() param: MasterDTO) {
    return this.masterService.faq(param);
  }

  @Get('/tnc')
  async tnc(@Query() param: MasterDTO) {
    return this.masterService.tnc(param);
  }

  @Get('/privacyPolicy')
  privacyPolicy() {
    return this.masterService.privacyPolicy();
  }

  @Get('/news')
  async news() {
    return this.masterService.news();
  }

  @Get('/banner/:type')
  async banner(@Param('type') type: number) {
    return this.masterService.banner(type);
  }

  @Get('/prizeVariant')
  async prizeVariant() {
    return this.masterService.prizeVariant();
  }

  @Get('/news/:id')
  async newsDetail(@Param('id') id: number) {
    return this.masterService.newsDetail(id);
  }

  @Get('/topic')
  topic() {
    return this.masterService.topic();
  }

  @Get('/periode')
  periode() {
    return this.masterService.periode();
  }

  @Get('/guide')
  guide() {
    return this.masterService.guide();
  }

  @Get('/notification')
  @UseGuards(JwtAuthGuard)
  notification(@User() user, @Query() param: PaginateDTO) {
    return this.masterService.notification(user, param);
  }

  @Get('/notification/:id')
  @UseGuards(JwtAuthGuard)
  notificationId(@User() user, @Param('id') id: number) {
    return this.masterService.notificationDetail(user, id);
  }

  @Get('/prize') // The '?' makes the 'id' parameter optional
  prize(@Query() param: PrizeDTO) {
    return this.masterService.prize(param);
  }

  @Post('/notificationRead')
  @UseGuards(JwtAuthGuard)
  readNotification(@User() user) {
    return this.masterService.notificationRead(user);
  }

  @Get('/getCity')
  getCity(@Query() param: GetCityDTO) {
    return this.masterService.getCity(param);
  }

  @Get('/notificationUnread')
  @UseGuards(JwtAuthGuard)
  countUnread(@User() user) {
    return this.masterService.notificationUnread(user);
  }

  @Get('/notificationBlast')
  blastNotification() {
    return this.masterService.blastNotification();
  }

  @Get('/prizeSubmit/:id')
  prizeSubmit(@Param('id') id: number) {
    return this.masterService.prizeSubmit(id);
  }

  @Get('/check-in')
  @UseGuards(JwtAuthGuard)
  dailyCheckIn(@User() user) {
    return this.masterService.dailyCheckIn(user);
  }

  @Get('/removeTicketStatus')
  removeTicket() {
    return this.masterService.removeTicket();
  }

  @Get('/whiteListGames')
  whiteListGames() {
    return this.masterService.whiteListGames();
  }

  @Get('/masterMission')
  @UseGuards(JwtAuthGuard)
  masterDailyMission(@User() user) {
    return this.masterService.dailyMission(user);
  }

  @Get('/clearSession')
  clearSession() {
    return this.masterService.clearSession();
  }
}
