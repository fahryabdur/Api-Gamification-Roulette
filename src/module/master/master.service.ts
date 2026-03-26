import { AppConfigService } from '@common/config/api/config.service';
import { CommonService } from '@common/services/common.service';
import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserRepository } from 'src/models/user/user.repository';

import { ScriptConfigService } from '@common/config/script/config.service';
import { MainDbConfigService } from '@common/config/db/config.service';
import { CouponDbService } from 'src/db/coupon-db/coupon-db.service';

import { CouponDBModel } from 'src/db/coupon-db/interfaces/model.interface';
import { PrizeRepository } from 'src/models/prize/prize.repository';
import { HistoryRepository } from 'src/models/history/history.repository';
import { FaqRepository } from 'src/models/faq/faq.repository';
import { NewsRepository } from 'src/models/news/news.repository';
import { TncRepository } from 'src/models/tnc/tnc.repository';
import { PointDBModel } from 'src/db/point-db/interfaces/model.interface';
import { PointDbService } from 'src/db/point-db/point-db.service';
import { UserRank } from 'src/models/user_rank/user-rank.entity';
import { NotificationRepository } from 'src/models/notification/notification.repository';
import {
  GetCityDTO,
  ListUserRankDTO,
  MasterDTO,
  PaginateDTO,
  PrizeDTO,
} from 'src/dto/master.dto';
import { UserRankPeriodeRepository } from 'src/models/user_rank_periode/user-rank_periode.repository';
import { ILike, Like, Not } from 'typeorm';
import { UserRankRepository } from 'src/models/user_rank/user-rank.repository';
import { CacheService } from '../cache/cache.service';
import { UserRankPeriode } from 'src/models/user_rank_periode/user-rank_periode.entity';
import { TopicRepository } from 'src/models/topic/topic.repository';
import { MasterGuideRepository } from 'src/models/master_guide/master_guide.repository';
import { PrizeVariantRepository } from 'src/models/prize_variant/prize_variant.repository';
import { BannerRepository } from 'src/models/banner/banner.repository';
import * as moment from 'moment-timezone';

// import 'moment/locale/id'; // ini penting buat bahasa Indonesia
import { DailyCheckIn } from 'src/models/daily-checkin/daily-checkin.entity';
import { MasterCheckInRepository } from 'src/models/master-checkin/master-checkin.repository';
import { MasterDailyMissionRepository } from 'src/models/master-daily-mission/master-daily-mission.repository';
import { LoginSessionRepository } from 'src/models/login_session/login_session.repository';
import { PrizeSubmitRepository } from 'src/models/prize-submit/prize-submit.repository';
import { PrivacyPolicyRepository } from 'src/models/privacy-policy/privacy-policy.repository';

@Injectable()
export class MasterService {
  private readonly couponDBModel: CouponDBModel;
  private readonly pointDBModel: PointDBModel;

  constructor(
    private readonly commonService: CommonService,
    private readonly appConfigService: AppConfigService,
    private readonly scriptService: ScriptConfigService,
    private readonly couponDBService: CouponDbService,
    private readonly pointDBService: PointDbService,
    private readonly mainDbConfigService: MainDbConfigService,
    private cacheService: CacheService,
  ) {
    this.couponDBModel = this.couponDBService.getCouponDbModels();
    this.pointDBModel = this.pointDBService.getPointDbModels();
  }

  @InjectRepository(FaqRepository)
  private faqRepository: FaqRepository;

  @InjectRepository(NewsRepository)
  private newsRepository: NewsRepository;

  @InjectRepository(TncRepository)
  private tncRepository: TncRepository;

  @InjectRepository(HistoryRepository)
  private historyRepository: HistoryRepository;

  @InjectRepository(NotificationRepository)
  private notificationRepository: NotificationRepository;

  @InjectRepository(PrizeRepository)
  private prizeRepository: PrizeRepository;

  @InjectRepository(UserRepository)
  private userRepository: UserRepository;

  @InjectRepository(UserRankPeriodeRepository)
  private userRankPeriodeRepository: UserRankPeriodeRepository;

  @InjectRepository(UserRankRepository)
  private userRankRepository: UserRankRepository;

  @InjectRepository(TopicRepository)
  private topicRepository: TopicRepository;

  @InjectRepository(MasterGuideRepository)
  private masterGuideRepository: MasterGuideRepository;

  @InjectRepository(PrizeVariantRepository)
  private prizeVariantRepository: PrizeVariantRepository;

  @InjectRepository(BannerRepository)
  private bannerRepository: BannerRepository;

  @InjectRepository(MasterCheckInRepository)
  private masterCheckInRepository: MasterCheckInRepository;

  @InjectRepository(MasterDailyMissionRepository)
  private masterDailyMissionRepository: MasterDailyMissionRepository;

  @InjectRepository(LoginSessionRepository)
  private loginSessionRepository: LoginSessionRepository;

  @InjectRepository(PrizeSubmitRepository)
  private prizeSubmitRepository: PrizeSubmitRepository;

  @InjectRepository(PrivacyPolicyRepository)
  private privacyPolicyRepository: PrivacyPolicyRepository;

  private sesorName(name: string) {
    return name
      .split('')
      .map((v, i) => {
        if (i % 2 !== 0 && v !== ' ') {
          v = '*';
        }
        return v;
      })
      .join('');
  }

  async getCity(param: GetCityDTO) {
    let { key, limit } = param;

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      limit = +limit || 10;
      let query = '';
      if (key) {
        query += ` WHERE city."name" ILIKE '%${key}%' `;
      }

      const result = await queryRunner.query(
        `select province.id as "provinceId", city.id as "cityId", province.name as "provinceName", city."name" as "cityName" from city join province on city."provinceId" = province.id ${query} order by province.name asc, city.name asc limit ${limit}`,
      );

      await queryRunner.commitTransaction();
      if (result.length === 0) {
        result.push({
          provinceId: null,
          cityId: null,
          provinceName: 'PROVINSI LAINNYA',
          cityName: 'KOTA LAINNYA',
        });
      }

      return { data: result };
    } catch (error) {
      console.error('Error during transaction:', error);

      // Rollback transaksi jika terjadi kesalahan
      await queryRunner.rollbackTransaction();
    } finally {
      // Pastikan koneksi ditutup
      await queryRunner.release();
    }

    return;
  }

  async faq(param: MasterDTO) {
    return this.faqRepository.find({
      where: { type: param.type, status: 1 },
      order: { id: 'ASC' },
    });
  }

  async news() {
    let berita: any = await this.newsRepository.find({
      where: { status: 1 },
      order: { sort: 'ASC' },
    });

    berita = berita.map((v) => {
      v.created_at = moment(v.created_at)
        .locale('ID')
        .tz('Asia/Jakarta')
        .format('DD MMMM YYYY || HH:mm');

      return v;
    });

    return berita;
  }

  async prizeVariant() {
    let prize = await this.prizeVariantRepository.find({
      where: { status: 1 },
      select: ['id', 'name', 'status'],
    });
    return prize;
  }
  async newsDetail(id: number) {
    let berita: any = await this.newsRepository.findOne({
      where: { status: 1, id },
    });

    berita.created_at = moment(berita.created_at)
      .locale('ID')
      .tz('Asia/Jakarta')
      .format('DD MMMM YYYY || HH:mm');

    return berita;
  }

  async tnc(param: MasterDTO) {
    return this.tncRepository.find({ where: { status: 1, type: param.type } });
  }

  async privacyPolicy() {
    return this.privacyPolicyRepository.findOne({ where: { status: 1 } });
  }

  async banner(type: number) {
    return this.bannerRepository.find({
      where: { status: 1, type: type },
    });
  }

  async periode() {
    return this.userRankPeriodeRepository
      .createQueryBuilder('user_rank_periode')
      .select([
        'user_rank_periode.description AS label',
        'user_rank_periode.id AS value',
      ])
      .getRawMany();
  }

  async notification(user, param: PaginateDTO) {
    let { page, rowPerPage } = param;

    const getCountAll = await this.notificationRepository.count({
      where: { userId: user.id },
    });
    const pagination = await this.commonService.pagination(
      page,
      rowPerPage,
      getCountAll,
    );
    const getNotification = await this.notificationRepository.query(
      `SELECT * from notification where "userId" = ${user.id} ORDER BY created_at desc ${pagination.query} `,
      [],
    );

    const count = await this.notificationRepository.count({
      where: { status: 0, userId: user.id },
    });
    return {
      data: {
        data: getNotification,
        totalData: pagination.totalData,
        totalPage: pagination.totalPage,
        dataPerPage: pagination.dataPerPage,
        countUnread: count,
      },
    };
  }

  async notificationUnread(user) {
    const count = await this.notificationRepository.count({
      where: { status: 0, userId: user.id },
    });

    return { count: count };
  }

  async notificationDetail(user, id: number) {
    return this.notificationRepository.findOne({
      where: { id, userId: user.id },
    });
  }

  async prize(param: PrizeDTO) {
    const today = moment().tz('Asia/Jakarta');
    const qb = this.prizeRepository
      .createQueryBuilder('prize')
      .leftJoinAndSelect('prize.prizeDetail', 'prizeDetail') // asumsinya relasi: @OneToMany(() => PrizeDetail, detail => detail.prize)
      .leftJoinAndSelect(
        'prize.prizeSchedule',
        'prizeSchedule',
        'prizeSchedule.status = :scheduleStatus',
        { scheduleStatus: 1 },
      )
      .where('prize.status = :status', { status: 1 });

    // Tambahkan kondisi dinamis
    if (param.id) {
      qb.andWhere('prize.uuid = :uuid', { uuid: param.id });
    }

    if (param.key) {
      qb.andWhere('prize.name ILIKE :key', { key: `%${param.key}%` });
    }

    if (param.variantId) {
      qb.andWhere('prize.variantId = :variantId', {
        variantId: param.variantId,
      });
    }

    // Select kolom tertentu dari prize
    qb.select([
      'prize.uuid',
      'prize.name',
      'prize.quantity',
      'prize.typeId',
      'prize.point',
      'prize.picture',
      'prize.textUrl',
      'prize.startDiscountTime',
      'prize.endDiscountTime',
      'prize.discount_point',
      'prize.isExist',
      'prizeDetail', // ini ambil semua kolom prizeDetail, bisa dipilih kalau mau lebih spesifik
      'prizeSchedule',
    ]);

    qb.orderBy('prize.sort', 'ASC').addOrderBy('prizeSchedule.id', 'DESC');

    const prizes = await qb.getMany();

    const modifiedPrizes = prizes.map((item) => {
      // cari schedule yang aktif hari ini
      const activeSchedule = (item.prizeSchedule || []).find((schedule) => {
        const start = moment(schedule.start_time).tz('Asia/Jakarta');
        const end = moment(schedule.end_time).tz('Asia/Jakarta');
        return today.isBetween(start, end, 'second', '[]');
      });

      // tentukan point final
      const finalPoint = activeSchedule ? activeSchedule.point : item.point;

      return {
        ...item,
        point: finalPoint, // override point prize dengan schedule aktif
        isSoon: item.isExist === 1 ? false : true,
        startDiscountTime: item.startDiscountTime
          ? moment(item.startDiscountTime)
              .tz('Asia/Jakarta')
              .format('YYYY-MM-DD HH:mm:ss')
          : null,
        endDiscountTime: item.endDiscountTime
          ? moment(item.endDiscountTime)
              .tz('Asia/Jakarta')
              .format('YYYY-MM-DD HH:mm:ss')
          : null,
        prizeDetail: (item.prizeDetail || [])
          .sort(
            (a, b) =>
              new Date(a.start_time).getTime() -
              new Date(b.start_time).getTime(),
          )
          .map((detail) => ({
            ...detail,
            start_time: detail.start_time
              ? moment(detail.start_time)
                  .tz('Asia/Jakarta')
                  .format('D MMMM YYYY')
              : null,
          })),
      };
    });

    return modifiedPrizes;
  }

  async guide() {
    return this.masterGuideRepository.find({
      where: { status: 1 },
      select: ['id', 'title', 'content', 'sort', 'created_at'],
    });
  }

  async notificationRead(user) {
    const exist = await this.notificationRepository.findOne({
      where: { status: 0, userId: user.id },
    });
    if (!exist) {
      throw new BadRequestException(`Notification tidak dapat ditemukan`);
    }

    return this.notificationRepository.update(
      { userId: user.id },
      { status: 1, updatedById: user.id },
    );
  }

  async topic() {
    return this.topicRepository
      .createQueryBuilder('topic')
      .select(['topic.id AS id', 'topic.title AS name'])
      .getRawMany();
  }

  async blastNotification() {
    const data = await this.userRepository.find({ select: ['id'] });
    const { blastFlashSale, blastFlastSaleTitle } =
      await this.commonService.generalParameter();

    const array = [];
    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    for (let index = 0; index < data.length; index++) {
      const element = data[index];
      array.push(
        `(${element.id},'${blastFlastSaleTitle}','${blastFlashSale}', 0,'')`,
      );
    }

    if (array.length > 0) {
      const syntax = `INSERT INTO "notification" ("userId", title, content, status, data) VALUES ${array.join(
        ',',
      )}`;
      await queryRunner.manager.query(syntax, []);
    }

    await queryRunner.commitTransaction();
    return { message: `Berhasil Melakukan blast ke ${data.length} Konsumen` };
  }

  async removeTicket() {
    return await this.prizeRepository.update({ typeId: 3 }, { status: 0 });
  }

  async whiteListGames() {
    const { whiteListGames } = await this.commonService.generalParameter();
    return whiteListGames;
  }

  // async dailyCheckIn(user) {
  //   let wheekDays = this._getCurrentWeek()
  //     .map((v) => `dailyCheckIn.checkInDate = '${v}'`)
  //     .join(' OR ');
  //   const currentIsoWeek = moment().tz('Asia/Jakarta').isoWeekday();
  //   const checkIn = await this.masterCheckInRepository
  //     .createQueryBuilder('masterCheckIn')
  //     .leftJoinAndMapOne(
  //       'masterCheckIn.dailiesCheckIn',
  //       DailyCheckIn,
  //       'dailyCheckIn',
  //       `masterCheckIn.id = dailyCheckIn.masterCheckinId AND (${wheekDays}) AND dailyCheckIn.userId = ${user.id}`,
  //     )
  //     .select('masterCheckIn.desc', 'desc')
  //     .addSelect('masterCheckIn.icon', 'icon')
  //     .addSelect('masterCheckIn.point', 'point')
  //     // .addSelect(
  //     //   `(CASE WHEN masterCheckIn.iso_week > ${currentIsoWeek} AND dailyCheckIn.id IS NULL THEN 1 WHEN dailyCheckIn.id IS NULL AND masterCheckIn.iso_week = ${currentIsoWeek} THEN 0 WHEN masterCheckIn.iso_week < ${currentIsoWeek} OR dailyCheckIn.id IS NOT NULL THEN 2 ELSE 3 END)`,
  //     //   'status',
  //     // )
  //     .addSelect(
  //       `(CASE WHEN dailyCheckIn.id IS NULL THEN 0 WHEN masterCheckIn.iso_week > ${currentIsoWeek} AND dailyCheckIn.id IS NULL THEN 1 ELSE 2 END)`,
  //       'status',
  //     )
  //     .orderBy('masterCheckIn.iso_week', 'ASC')
  //     .getRawMany();
  //   return checkIn;
  // }

  async dailyCheckIn(user) {
    const weekDays = this._getCurrentWeek(); // ['2025-10-27', '2025-10-28', ...]
    const currentIsoDay = moment().tz('Asia/Jakarta').isoWeekday();
    const dateParams = weekDays.map((_, i) => `$${i + 2}`).join(', ');

    const query = `
  WITH user_checkins AS (
    SELECT
      dci."masterCheckinId",
      dci."checkInDate",
      dci.status,
      ROW_NUMBER() OVER (ORDER BY dci."checkInDate") AS rn
    FROM daily_check_in dci
    WHERE dci."userId" = $1
      AND dci."checkInDate" IN (${dateParams})
  ),
  next_checkin AS (
    SELECT COALESCE(MAX(rn) + 1, 1) AS next_rn FROM user_checkins
  )
  SELECT
    mc.id AS "masterCheckInId",
    mc."desc",
    mc.icon,
    mc.point,
    mc.iso_week AS "isoWeekday",
    COALESCE(dci."userId", $1) AS "userId",
    dci.id AS "dailyCheckInId",
    dci."checkInDate",
    COALESCE(dci.status, 0) AS status,

    CASE
      WHEN dci.id IS NOT NULL THEN 'checked'
      WHEN mc.iso_week = (SELECT next_rn FROM next_checkin) THEN 'next'
      WHEN mc.iso_week = ${currentIsoDay} AND dci.id IS NULL THEN 'today'
      WHEN mc.iso_week < ${currentIsoDay} AND dci.id IS NULL THEN 'missed'
      ELSE 'upcoming'
    END AS "state"

  FROM master_check_in mc
  LEFT JOIN daily_check_in dci
    ON mc.id = dci."masterCheckinId"
    AND dci."userId" = $1
    AND dci."checkInDate" IN (${dateParams})
  WHERE mc.is_deleted = 0
  ORDER BY mc.iso_week ASC;
  `;

    const result = await this.masterCheckInRepository.query(query, [
      user.id,
      ...weekDays,
    ]);
    return result;
  }

  private _getCurrentWeek() {
    var currentDate = moment().tz('Asia/Jakarta');

    var weekStart = currentDate.clone().startOf('isoWeek');
    var weekEnd = currentDate.clone().endOf('isoWeek');

    var days = [];

    for (var i = 0; i <= 6; i++) {
      days.push(
        moment(weekStart)
          .tz('Asia/Jakarta')
          .add(i, 'days')
          .format('YYYY-MM-DD'),
      );
    }
    return days;
  }

  async dailyMission(user) {
    return await this.masterDailyMissionRepository.query(
      `
  SELECT
  mdm.id AS "masterDailyMissionId",
  mdm.day_number,
  mdm.mission_type,
  mdm.reward_points,
  mdm.description,
  COALESCE(dm."userId", $1) AS "userId",           -- default userId tertentu
  COALESCE(dm.status, 0) AS status,                 -- default status 0
  COALESCE(dm."month", TO_CHAR(NOW(), 'MM')) AS "month", -- default bulan saat ini
  COALESCE(dm."year", TO_CHAR(NOW(), 'YYYY')) AS "year",
  COALESCE(dm."checkInDate", NULL) AS "checkInDate",
  dm.id AS "dailyMissionId",
  mdm.is_deleted,
  CASE
  WHEN COALESCE(dm.status, 0) = 2 THEN 'klaim'   -- << TAMBAHAN DI SINI
  WHEN mdm.day_number = EXTRACT(DAY FROM NOW())
       AND COALESCE(dm."month", TO_CHAR(NOW(), 'MM')) = TO_CHAR(NOW(), 'MM')
       AND COALESCE(dm."year", TO_CHAR(NOW(), 'YYYY')) = TO_CHAR(NOW(), 'YYYY')
    THEN 'today'
  WHEN mdm.day_number < EXTRACT(DAY FROM NOW())
       AND COALESCE(dm.status, 0) = 0
       AND COALESCE(dm."month", TO_CHAR(NOW(), 'MM')) = TO_CHAR(NOW(), 'MM')
       AND COALESCE(dm."year", TO_CHAR(NOW(), 'YYYY')) = TO_CHAR(NOW(), 'YYYY')
    THEN 'expired'
  ELSE 'success'
END AS "mission_state",
TO_CHAR(
    MAKE_DATE(
        COALESCE(dm."year", TO_CHAR(NOW(), 'YYYY'))::INT,
        COALESCE(dm."month", TO_CHAR(NOW(), 'MM'))::INT,
        mdm.day_number
    ),
    'DD Mon YYYY'
) AS "mission_date",
mdm.url,
mdm.message_title,
mdm.message_body,
mdm.message_footer,
mdm.message_button
FROM master_daily_mission mdm
LEFT JOIN daily_mission dm
  ON mdm.id = dm."masterDailyMissionId"
  AND dm."userId" = $1
  AND dm."month" = TO_CHAR(NOW(), 'MM')
  AND dm."year" = TO_CHAR(NOW(), 'YYYY')
WHERE mdm.is_deleted = 0
AND mdm.status = 1
AND mdm.day_number <= EXTRACT(
    DAY FROM (
        DATE_TRUNC('month', NOW())
        + INTERVAL '1 month'
        - INTERVAL '1 day'
    )
)
ORDER BY mdm.day_number
    `,
      [user.id],
    );
  }

  async clearSession() {
    return this.loginSessionRepository.delete({ status: 0 });
  }

  async prizeSubmit(id: number) {
    return this.prizeSubmitRepository.find({
      where: { prizeSubmitCategoryId: id, status: 1 },
    });
  }
}
