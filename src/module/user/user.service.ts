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
import {
  CompleteMissionDTO,
  ImageString,
  IPrizeSetting,
  ListHistoryDTO,
  PointRedeemDTO,
  SubmitCodeUniqueDTO,
  TopupWinnerDTO,
  UserUpdateDTO,
  WordingShareDTO,
} from 'src/dto/user.dto';
import axios from 'axios';
import * as fs from 'fs';
import * as moment from 'moment';
import 'moment/locale/id';

import { custom } from 'joi';
import { path as appRoot } from 'app-root-path';
import Redis from 'ioredis';

import { PeriodeRepository } from 'src/models/periode/periode.repository';
import { WhiteListRepository } from 'src/models/white_list/white_list.repository';
import { ScriptConfigService } from '@common/config/script/config.service';
import { MainDbConfigService } from '@common/config/db/config.service';
import { GeneralParameterRepository } from 'src/models/general_parameter/general_parameter.repository';
import { Users } from 'src/models/user/user.entity';
import { Entries } from 'src/models/entries/entries.entity';
import { Attachment } from 'src/models/attachment/attachment.entity';
import { CouponDbService } from 'src/db/coupon-db/coupon-db.service';
import { runInThisContext } from 'vm';
import e, { query } from 'express';
import { EntriesRepository } from 'src/models/entries/entries.repository';
import { CouponRepository } from 'src/models/coupon/coupon.repository';

import { CouponDBModel } from 'src/db/coupon-db/interfaces/model.interface';
import { CouponVariantRepository } from 'src/models/coupon_variant/coupon_variant.repository';
import { PrizeRepository } from 'src/models/prize/prize.repository';
import { Voucher } from 'src/models/eVoucher/eVoucher.entity';
import { WinnerRepository } from 'src/models/winner/winner.repository';
import { HistoryRepository } from 'src/models/history/history.repository';
import { PointDBModel } from 'src/db/point-db/interfaces/model.interface';
import { PointDbService } from 'src/db/point-db/point-db.service';
import { UserRank } from 'src/db/point-db/models/point_rank.entity';
import { History } from 'src/models/history/history.entity';
import { Winner } from 'src/models/winner/winner.entity';
import { Coupon } from 'src/models/coupon/coupon.entity';
import { NotificationRepository } from 'src/models/notification/notification.repository';
import { Notification } from 'src/models/notification/notification.entity';
import { Between, IsNull, Not, QueryRunner, Raw } from 'typeorm';
import { ScriptRepository } from 'src/models/script/script.repository';
import { Queue } from 'bull';
import { InjectQueue } from '@nestjs/bull';
import { Connection } from 'mongoose';

import * as Jimp from 'jimp';
import { HistoryDetailRepository } from 'src/models/history_detail/history_detail.repository';
import { VoucherRepository } from 'src/models/eVoucher/eVoucher.repository';
import { UserRankRepository } from 'src/models/user_rank/user-rank.repository';
import { UserRankPeriodeRepository } from 'src/models/user_rank_periode/user-rank_periode.repository';
import { PrizeSettingRepository } from 'src/models/prize_setting/prize_setting.repository';
import { Allocation } from 'src/models/allocation/allocation.entity';
import { AllocationRepository } from 'src/models/allocation/allocation.repository';
import { BlackListRepository } from 'src/models/black_list/black_list.repository';
import { MSpecialPointRepository } from 'src/models/m_special_point/m_special_point.repository';
import { TSpecialPointRepository } from 'src/models/t_special_point/t_special_point.repository';
import { TransactionLimitationRepository } from 'src/models/transaction_limitation/transaction_limitation.repository';
import { PrizeDetailRepository } from 'src/models/prize_detail/prize_detail.repository';
import { RateLimiterMongo, RateLimiterRedis } from 'rate-limiter-flexible';
import { LotteryUserRepository } from 'src/models/lottery-user/lottery-user.repository';
import { LotteryGlobalRepository } from 'src/models/lottery-global/lottery-global.repository';
import { LoginSessionRepository } from 'src/models/login_session/login_session.repository';
import { RateLimiterService } from '../rate-limiter/rate-limiter.service';
import { TSpecialPoint } from 'src/models/t_special_point/t_special_point.entity';
import { DailyCheckIn } from 'src/models/daily-checkin/daily-checkin.entity';
import { MasterCheckInRepository } from 'src/models/master-checkin/master-checkin.repository';
import { DailyCheckInRepository } from 'src/models/daily-checkin/daily-checkin.repository';
import { MasterDailyMissionRepository } from 'src/models/master-daily-mission/master-daily-mission.repository';
import { DailyMissionRepository } from 'src/models/daily-mission/daily-mission.repository';
import { User } from '@common/decorators/param.user.decorator';
import { MysteryBoxRepository } from 'src/models/mystery-box/mystery-box.repository';
import { PrizeScheduleRepository } from 'src/models/prize-schedule/prize-schedule.repository';
import { PrizeSubmitRepository } from 'src/models/prize-submit/prize-submit.repository';
import { PrizeSubmitCategoryRepository } from 'src/models/prize-submit-category/prize-submit-category.repository';

const { createCanvas, loadImage, registerFont } = require('canvas');

@Injectable()
export class UserService {
  private readonly couponDBModel: CouponDBModel;
  private readonly pointDBModel: PointDBModel;
  private readonly redisClient: Redis;
  private readonly rateLimiter: RateLimiterRedis;
  private readonly ratelimiterMongo: RateLimiterMongo;
  constructor(
    @InjectQueue('redeem') private redeemQueue: Queue,
    private readonly commonService: CommonService,
    private readonly appConfigService: AppConfigService,
    private readonly scriptService: ScriptConfigService,
    private readonly couponDBService: CouponDbService,
    private readonly pointDBService: PointDbService,
    private readonly mainDbConfigService: MainDbConfigService,
    private readonly rateLimiterService: RateLimiterService,
    @Inject('THROTTLE_DB_CONNECTION') private throttleDbConnection: Connection,
  ) {
    this.couponDBModel = this.couponDBService.getCouponDbModels();
    this.pointDBModel = this.pointDBService.getPointDbModels();
    this.redisClient = new Redis();
    this.rateLimiter = new RateLimiterRedis({
      storeClient: this.redisClient,
      keyPrefix: 'rate-limiter-web-validasi',
      points: 5,
      duration: 1,
      blockDuration: 86400,
    });
    this.ratelimiterMongo = new RateLimiterMongo({
      storeClient: this.throttleDbConnection,
      keyPrefix: 'rate-limiter-web-game',
      points: 5,
      duration: 5,
      blockDuration: 100,
    });
  }

  @InjectRepository(UserRepository)
  private UserRepository: UserRepository;

  @InjectRepository(PeriodeRepository)
  private periodeRepository: PeriodeRepository;

  @InjectRepository(WhiteListRepository)
  private whiteListRepository: WhiteListRepository;

  @InjectRepository(EntriesRepository)
  private entriesRepositry: EntriesRepository;

  @InjectRepository(CouponVariantRepository)
  private couponVariantRepository: CouponVariantRepository;

  @InjectRepository(PrizeRepository)
  private prizeRepository: PrizeRepository;

  @InjectRepository(WinnerRepository)
  private winnerRepository: WinnerRepository;

  @InjectRepository(HistoryRepository)
  private historyRepository: HistoryRepository;

  @InjectRepository(CouponRepository)
  private couponRepository: CouponRepository;

  @InjectRepository(NotificationRepository)
  private notificationRepository: NotificationRepository;

  @InjectRepository(ScriptRepository)
  private scriptRepository: ScriptRepository;

  @InjectRepository(HistoryDetailRepository)
  private historyDetailRepository: HistoryDetailRepository;

  @InjectRepository(VoucherRepository)
  private voucherRepository: VoucherRepository;

  @InjectRepository(UserRankRepository)
  private userRankRepository: UserRankRepository;

  @InjectRepository(UserRankPeriodeRepository)
  private userRankPeriodeRepository: UserRankPeriodeRepository;

  @InjectRepository(PrizeSettingRepository)
  private prizeSettingRepository: PrizeSettingRepository;

  @InjectRepository(AllocationRepository)
  private allocationRepository: AllocationRepository;

  @InjectRepository(BlackListRepository)
  private blackListRepository: BlackListRepository;

  @InjectRepository(MSpecialPointRepository)
  private masterSpecialPointRepository: MSpecialPointRepository;

  @InjectRepository(TSpecialPointRepository)
  private transactionSpecialPointRepository: TSpecialPointRepository;

  @InjectRepository(TransactionLimitationRepository)
  private transactionLimitationRepository: TransactionLimitationRepository;

  @InjectRepository(PrizeDetailRepository)
  private prizeDetailRepository: PrizeDetailRepository;

  @InjectRepository(LotteryUserRepository)
  private lotteryUserRepository: LotteryUserRepository;

  @InjectRepository(LotteryGlobalRepository)
  private lotteryGlobalRepository: LotteryGlobalRepository;

  @InjectRepository(LoginSessionRepository)
  private loginSessionRepository: LoginSessionRepository;

  @InjectRepository(MasterCheckInRepository)
  private masterCheckInRepository: MasterCheckInRepository;

  @InjectRepository(DailyCheckInRepository)
  private dailyCheckInRepository: DailyCheckInRepository;

  @InjectRepository(MasterDailyMissionRepository)
  private masterDailyMissionRepository: MasterDailyMissionRepository;

  @InjectRepository(DailyMissionRepository)
  private dailyMissionRepository: DailyMissionRepository;

  @InjectRepository(MysteryBoxRepository)
  private mysteryBoxRepository: MysteryBoxRepository;

  @InjectRepository(PrizeScheduleRepository)
  private prizeScheduleRepository: PrizeScheduleRepository;

  @InjectRepository(PrizeSubmitRepository)
  private prizeSubmitRepository: PrizeSubmitRepository;

  @InjectRepository(PrizeSubmitCategoryRepository)
  private prizeSubmitCategoryRepository: PrizeSubmitCategoryRepository;

  private _prizeWhere(prizeId: number) {
    return prizeId == 1 ? ` AND (history.type = 0 OR history.type = 3)` : '';
  }

  private _keyWhere(prizeId: number, status: number, key: string) {
    let keyCode = '';

    if (prizeId == 1 && key) {
      keyCode += ` AND (prize.name ILIKE '%${key}% OR history.desc ILIKE '%${key}%') `;
    }

    if (status == 1 && key) {
      keyCode += ` AND (entries.coupon ILIKE '%${key}%' OR history.desc ILIKE '%${key}%')`;
    }

    if (prizeId != 1 && status != 1 && key) {
      keyCode = ` AND (prize.name ILIKE '%${key}%' OR entries.coupon ILIKE '%${key}%' OR history.desc ILIKE '%${key}%')`;
    }

    return keyCode;
  }

  private _variantWhere(prizeId: number, status: number, variantId: number) {
    let keyCode = '';

    if (prizeId == 1 && status != 1 && variantId) {
      keyCode += ` AND prize.variantId = ${variantId}`;
    }

    if (prizeId != 1 && status != 1 && variantId) {
      keyCode += ` AND prize.variantId = ${variantId}`;
    }

    return keyCode;
  }

  private _whereStatus(status: number) {
    return status == 1
      ? ` AND (entries.is_valid = 1 or entries.is_valid = 0  OR entries.id IS NULL) AND (history.type = 1 OR history.type > 3)`
      : '';
  }

  private async _scriptText(type: number, name: string) {
    return this.scriptRepository.findOne({
      where: { status: 1, type, name },
    });
  }

  private _whereCoupon(coupon: string) {
    coupon = coupon.toUpperCase();
    return coupon === '' ? '' : ` AND UPPER(prize.name) LIKE '%${coupon}%'`;
  }

  private async _validasiLimit(
    setting: IPrizeSetting,
    userId: number,
    mysteryBox: number,
  ): Promise<1 | 0> {
    const prize = setting.prize;

    // if (setting.prize.id === 21 && setting.limit > 0) {
    //   // validasi limit win per day
    //   const countWinner = await this.winnerRepository
    //     .createQueryBuilder('winner')
    //     .innerJoin('winner.prize', 'prize')
    //     .where(
    //       'prize.id = :prizeId AND winner.userId = :userId AND winner.is_mystery_box = :mysteryBox',
    //       {
    //         prizeId: prize.id,
    //         userId,
    //         mysteryBox: mysteryBox,
    //       },
    //     )
    //     .getCount();

    //   if (countWinner >= setting.limit) {
    //     return 0;
    //   }
    // }

    if (setting.limitPerDay > 0) {
      const startOfDay = moment().startOf('day').toDate(); // 00:00:00
      const endOfDay = moment().endOf('day').toDate(); // 23:59:59

      const countWinner = await this.winnerRepository
        .createQueryBuilder('winner')
        .innerJoin('winner.prize', 'prize')
        .where('winner.userId = :userId', { userId })
        .andWhere('winner.is_mystery_box = :mysteryBox', { mysteryBox })
        .andWhere('winner.created_at BETWEEN :startOfDay AND :endOfDay', {
          startOfDay,
          endOfDay,
        })
        .getCount();

      if (countWinner >= setting.limitPerDay) {
        return 0;
      }
    }

    return 1;
  }

  private async _validasiLimitSubmit(setting: IPrizeSetting, userId: number) {
    const prize = setting.prize;

    if (setting.limit > 0) {
      const countWinner = await this.winnerRepository
        .createQueryBuilder('winner')
        .innerJoin('winner.prize', 'prize')
        .where('winner.userId = :userId', { userId })
        .andWhere('winner.prizeId = :prizeId', { prizeId: prize.id })
        .getCount();

      if (countWinner >= setting.limit) {
        return 0;
      }
    }

    return 1;
  }

  async validateFileType(
    file: Express.Multer.File,
    tempFilePath: string,
    filename: string,
  ): Promise<void> {
    const fileExtension = file.originalname.split('.').pop().toLowerCase();
    const fileSize = file.size;

    let script = await this.scriptService;
    const { allowedImage, maxFileSize, scriptSubmit } =
      await this.commonService.generalParameter();
    //extensionFile
    const resExtensionFile = await this._scriptText(
      scriptSubmit,
      'extensionFile',
    );

    //maximumFile
    const resMaximumFile = await this._scriptText(scriptSubmit, 'maximumFile');

    return new Promise(async (resolve, reject) => {
      //check file extension

      if (!allowedImage.includes(fileExtension)) {
        fs.unlinkSync(tempFilePath);
        return reject(
          new BadRequestException({
            statusCode: 400,
            error: 'Bad Request',
            message: `${resExtensionFile.messageBody}`,
            data: {
              title: `${resExtensionFile.title}`,
              message: `${resExtensionFile.messageBody}`,
            },
          }),
        );
      }

      //check file size
      if (fileSize > maxFileSize) {
        fs.unlinkSync(tempFilePath);
        return reject(
          new BadRequestException({
            statusCode: 400,
            error: 'Bad Request',
            message: `${resMaximumFile.messageBody}`,
            data: {
              title: `${resMaximumFile.title}`,
              message: `${resMaximumFile.messageBody}`,
            },
          }),
        );
      }

      resolve();
    });
  }

  async getMe(user) {
    const getPicture = await this.UserRepository.findOne({
      where: { id: user.id },
      select: ['picture', 'point', 'special_point', 'identity'],
    });

    let pointNow = getPicture.point + getPicture.special_point;

    const prizes = await this.prizeRepository.find({
      where: { status: 1, typeId: 3 },
    });

    const prizeWheel = await this.prizeRepository.find({
      where: { typeId: 4 },
      select: ['id'],
    });

    const prizeIds = prizeWheel.map((p) => p.id);

    const lotteryUser = await this.lotteryUserRepository.findOne({
      where: { userId: user.id },
    });

    const now = moment().format('YYYY-MM-DD'); // contoh: 2025-08-28

    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    const { wheelSocialMedia } = masterSpecialPoint;

    let { spinWheelDaily } = await this.commonService.generalParameter();

    const shareMediaPerDay = await this.transactionSpecialPointRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId: user.id })
      .andWhere(`to_char(transaction.created_at, 'YYYY-MM-DD') = :date`, {
        date: moment().format('YYYY-MM-DD'),
      })
      .andWhere('transaction.userSpecialId = :userSpecialId', {
        userSpecialId: wheelSocialMedia.id,
      })
      .getCount();

    const wheelPerDay = await this.winnerRepository
      .createQueryBuilder('winner')
      .where('winner."userId" = :userId', { userId: user.id })
      .andWhere('winner."prizeId" IN (:...prizeIds)', { prizeIds })
      .andWhere(`to_char(winner.created_at, 'YYYY-MM-DD') = :date`, {
        date: moment().format('YYYY-MM-DD'),
      })
      .getCount();

    const chanceLeft = +spinWheelDaily - wheelPerDay;

    const rcvdHour = moment().format('HH:mm:ss');
    const result = [];

    for (const prize of prizes) {
      // Cek apakah ada prizeSetting untuk prize ini berdasarkan waktu sekarang
      const prizeSettings = await this.prizeSettingRepository
        .createQueryBuilder('PrizeSetting')
        .innerJoinAndSelect('PrizeSetting.prize', 'prize')
        .where(
          ':rcvdHour BETWEEN PrizeSetting.startTime AND PrizeSetting.endTime AND PrizeSetting.status = 1 AND PrizeSetting.prizeId = :prizeId',
          { rcvdHour, prizeId: prize.id },
        )
        .orderBy('PrizeSetting.sort', 'ASC')
        .getOne();

      // Jika ada prizeSettings untuk prize ini
      if (prizeSettings) {
        // Validasi limit
        const validationLimit = await this._validasiLimit(
          prizeSettings,
          user.id,
          1,
        );

        if (validationLimit === 0) {
          // Jika return 0, tampilkan pesan batas terlampaui
          result.push(prizeSettings.prize.uuid);
        }
      }
      // Jika tidak ada prizeSettings, tidak ditambahkan ke result
    }

    const data = {
      ...user,
      identity: getPicture.identity ? 1 : 0,
      picture: getPicture.picture,
      ktp: getPicture.identity,
      prizeLimit: result,
      spin: {
        total_spin: chanceLeft,
        total_point_used: pointNow,
        isShareMedia: shareMediaPerDay < 1 ? 0 : 1,
        // isShareMedia: 0,
      },
    };
    return data;
  }

  async submitCode(
    param: SubmitCodeUniqueDTO,
    files: Express.Multer.File[],
    user,
  ) {
    let isValid = 0;
    const { code, type } = param;

    const upperCaseCode = code.toUpperCase();
    let validationLimit = 0;
    let allocation;
    let prizeSubmit;
    let prizeSubmitCategory;
    let responseWinner = '';
    let isLucky = 0;
    let masterPrizeSubmit: any;

    const {
      urlImage,
      scriptSubmit,
      intervalEntries,
      maxSubmitPromo,
      parameterMint8,
      parameterLemonMint8,
      ekstraPointTitle,
      ekstraPointBody,
      brandId,
      apiTopup,
      isTopup,
      prizeSubmitId,
      hadiahLangsungContent,
    } = await this.commonService.generalParameter();

    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    const {
      registrasiSpecialIndependence,
      submitCodeSpecialIndependence,
      extraPointCumulative,
    } = masterSpecialPoint;

    const nowDate = moment().format('YYYY-MM-DD HH:mm:ss');
    const nowYM = moment().format('YYYY-MM');
    const nowTime = moment();
    const rcvdHour = moment().format('HH:mm:ss');

    const prizeSettings = await this.prizeSettingRepository
      .createQueryBuilder('PrizeSetting')
      .innerJoinAndSelect('PrizeSetting.prize', 'prize')
      .where(
        ':rcvdHour BETWEEN PrizeSetting.startTime AND PrizeSetting.endTime AND PrizeSetting.status = 1 AND PrizeSetting.prizeId = :prizeId',
        {
          rcvdHour,
          prizeId: +prizeSubmitId,
        },
      )
      .orderBy('PrizeSetting.sort', 'ASC')
      .getOne();

    //belumDimulai
    const resBelumDimulai = await this._scriptText(
      scriptSubmit,
      'belumDimulai',
    );

    //berakhir
    const resBerakhir = await this._scriptText(scriptSubmit, 'berakhir');
    //wrongCode
    const resWrongCode = await this._scriptText(scriptSubmit, 'wrongCode');
    //codeUsed
    const resCodeUsed = await this._scriptText(scriptSubmit, 'codeUsed');
    //correct
    let resCorrect = await this._scriptText(scriptSubmit, 'correct');

    //correct lucky
    let resCorrectLucky = await this._scriptText(scriptSubmit, 'correctLucky');

    //correct unclucky
    let resCorrectUnlucky = await this._scriptText(
      scriptSubmit,
      'correctUnlucky',
    );

    const tempPath = `${appRoot}/../temp/file`;
    const tempFilePath = `${tempPath}/${files[0].filename}`;

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    const now = moment().format('YYYY-MM-DD HH:mm:ss');

    const periodeStart = await this.periodeRepository
      .createQueryBuilder('periode')
      .where(
        "TO_CHAR(periode.periode_start, 'YYYY-MM-DD HH24:MI:SS') <= :time",
        {
          time: now,
        },
      )
      .getOne();

    const periodeEnd = await this.periodeRepository
      .createQueryBuilder('periode')
      .where("TO_CHAR(periode.periode_end, 'YYYY-MM-DD HH24:MI:SS') > :time", {
        time: now,
      })
      .getOne();

    const whiteList = await this.whiteListRepository
      .createQueryBuilder('white_list')
      .innerJoin('users', 'users', 'white_list.sender = users.hp')
      .where('white_list.sender = :sender', {
        sender: user.hp,
      })
      .getOne();

    const userBlackList = await this.blackListRepository
      .createQueryBuilder('blacklist')
      .where('blacklist.sender = :sender', { sender: user.hp })
      .andWhere('(blacklist.type = :type1 OR blacklist.type = :type2)', {
        type1: 1,
        type2: 2,
      })
      .getOne();

    if (userBlackList) {
      return {
        statusCode: 400,
        error: 'Bad Request',
        message: `Silahkan Hubungi Customer Service Lebih Lanjut`,
        data: {
          message: `Silahkan Hubungi Customer Service Lebih Lanjut`,
        },
      };
    }

    if (!periodeStart && !whiteList) {
      return this.commonService.invalidScriptSubmit(resBelumDimulai);
    }

    if (!periodeEnd) {
      return this.commonService.invalidScriptSubmit(resBerakhir);
    }

    await this.validateFileType(files[0], tempFilePath, files[0].filename);

    let userPoint = await this.UserRepository.findOne({
      where: { id: user.id },
      select: ['id', 'point', 'count_winner_double_point'],
    });

    let existCode = await this.couponDBModel.Coupon.Coupon.findOne({
      coupon: upperCaseCode,
    });

    const rcvdTime = moment().format('YYYY-MM-DD HH:mm:ss');

    const timeLimitLower = moment(rcvdTime)
      .subtract(intervalEntries, 'seconds')
      .format('YYYY-MM-DD HH:mm:ss');
    const timeLimitUpper = moment(rcvdTime).format('YYYY-MM-DD HH:mm:ss');

    const spamCount = await this.entriesRepositry.count({
      where: {
        userId: user.id,
        rcvd_time: Between(timeLimitLower, timeLimitUpper),
        is_valid: 0,
      },
    });

    let variantPoint = 0;
    let variantDoublePoint = 0;
    let ekstraPoint = 0;
    let countValid = 0;
    let isExistEkstraPoint = 0;

    let users: Users = null;
    let userRank: UserRank = null;
    let entries: Entries = null;
    let attachment: Attachment = null;
    let history: History = null;
    let winner: Winner = null;
    let isTransactionCommitted = false;
    let needToBlacklist = false;
    let ekstraPointWording = '';

    let isPromo = false;
    let isExtraPoint = false;
    let isModulus = false;

    if (
      submitCodeSpecialIndependence.startDate <= rcvdTime &&
      submitCodeSpecialIndependence.endDate >= rcvdTime &&
      userPoint.count_winner_double_point < maxSubmitPromo
    ) {
      isPromo = true;
    }

    if (
      extraPointCumulative.startDate <= rcvdTime &&
      extraPointCumulative.endDate >= rcvdTime
    ) {
      isExtraPoint = true;
      isExistEkstraPoint = await this.transactionSpecialPointRepository.count({
        where: {
          userId: user.id,
          userSpecialId: extraPointCumulative.id,
          created_at: Between(
            extraPointCumulative.startDate,
            extraPointCumulative.endDate,
          ),
        },
      });
    }

    try {
      if (userPoint) {
        //Kode Unik Tidak Ditemukan
        if (!existCode) {
          await this.rateLimiterService.consume(user.id.toString(), 2);
          if (spamCount >= 4) {
            needToBlacklist = true;
          }

          if (needToBlacklist) {
            const userBlackListTx = await queryRunner.manager
              .createQueryBuilder('black_list', 'blacklist')
              .where('blacklist.sender = :sender', { sender: user.hp })
              .setLock('pessimistic_write')
              .andWhere(
                '(blacklist.type = :type1 OR blacklist.type = :type2)',
                {
                  type1: 2,
                  type2: 3,
                },
              )
              .getOne();

            if (!userBlackListTx) {
              await queryRunner.manager
                .createQueryBuilder()
                .insert()
                .into('black_list')
                .values({
                  name: user.name,
                  sender: user.hp,
                  userId: user.id,
                  type: 2,
                })
                .execute();
            } else if (userBlackListTx.type === 3) {
              await queryRunner.manager
                .createQueryBuilder()
                .update('black_list')
                .set({ type: 1 })
                .where('id = :id', { id: userBlackListTx.id })
                .execute();
            }
          }

          entries = await queryRunner.manager
            .insert(Entries, {
              userId: user.id,
              hp: user.hp,
              sender: user.hp,
              rcvd_time: moment().format('YYYY-MM-DD HH:mm:ss'),
              mediaId: 4,
              created_at: nowDate,
              updated_at: nowDate,
              is_valid: 0,
              coupon: upperCaseCode,
              invalidReasonId: 13,
              status: 1,
              totalPoint: 0,
              message: 'Kode unik tidak terdaftar',
            })
            .then((v: any) => v.generatedMaps[0]);

          //kondisi spam blacklist

          await queryRunner.commitTransaction();
          isTransactionCommitted = true;

          try {
            fs.unlinkSync(tempFilePath);
          } catch (e) {
            console.warn('Gagal hapus file sementara:', e.message);
          }

          return this.commonService.invalidScriptSubmit(resWrongCode);
        }

        //Kode Unik Sudah Digunakan
        if (existCode && existCode.status == 1) {
          await this.rateLimiterService.consume(user.id.toString(), 2);
          if (spamCount >= 4) {
            needToBlacklist = true;
          }

          if (needToBlacklist) {
            const userBlackListTx = await queryRunner.manager
              .createQueryBuilder('black_list', 'blacklist')
              .where('blacklist.sender = :sender', { sender: user.hp })
              .setLock('pessimistic_write')
              .andWhere(
                '(blacklist.type = :type1 OR blacklist.type = :type2)',
                {
                  type1: 2,
                  type2: 3,
                },
              )
              .getOne();

            if (!userBlackListTx) {
              await queryRunner.manager
                .createQueryBuilder()
                .insert()
                .into('black_list')
                .values({
                  name: user.name,
                  sender: user.hp,
                  userId: user.id,
                  type: 2,
                })
                .execute();
            } else if (userBlackListTx.type === 3) {
              await queryRunner.manager
                .createQueryBuilder()
                .update('black_list')
                .set({ type: 1 })
                .where('id = :id', { id: userBlackListTx.id })
                .execute();
            }
          }
          entries = await queryRunner.manager
            .insert(Entries, {
              userId: user.id,
              hp: user.hp,
              sender: user.hp,
              mediaId: 4,
              rcvd_time: moment().format('YYYY-MM-DD HH:mm:ss'),
              created_at: nowDate,
              updated_at: nowDate,
              invalidReasonId: 14,
              coupon: upperCaseCode,
              is_valid: 0,
              status: 1,
              totalPoint: 0,
              message: '`Kode Unik Sudah digunakan',
            })
            .then((v: any) => v.generatedMaps[0]);

          await queryRunner.commitTransaction();
          isTransactionCommitted = true;

          try {
            fs.unlinkSync(tempFilePath);
          } catch (e) {
            console.warn('Gagal hapus file sementara:', e.message);
          }

          return this.commonService.invalidScriptSubmit(resCodeUsed);
        }
        //Kode Unik Tersedia
        if (existCode && existCode.status == 0) {
          if (prizeSettings) {
            validationLimit = await this._validasiLimitSubmit(
              prizeSettings,
              user.id,
            );

            if (validationLimit == 1) {
              allocation = await this.allocationRepository
                .createQueryBuilder('allocation')
                .where(
                  "allocation.prizeId = :prizeId AND allocation.status = :status AND to_char(allocation.allocation_date,'YYYY-MM-DD HH24:MI:SS') <= :rcvdTime",
                  {
                    prizeId: prizeSubmitId,
                    status: 0,
                    rcvdTime: nowDate,
                  },
                )
                .orderBy('RANDOM()')
                .limit(1)
                .getOne();

              if (allocation) {
                prizeSubmitCategory =
                  await this.prizeSubmitCategoryRepository.findOne({
                    where: { id: allocation.prizeSubmitCategoryId },
                  });
              }
            }
          }
          const variant = await this.couponVariantRepository.findOne({
            where: { id: existCode.variantId },
          });

          const entriesValid = await this.entriesRepositry.count({
            where: {
              userId: user.id,
              rcvd_time: Between(
                extraPointCumulative.startDate,
                extraPointCumulative.endDate,
              ),

              is_valid: 1,
            },
          });

          countValid = +entriesValid + 1;

          variantPoint = variant ? variant.point : 0;
          variantDoublePoint =
            isPromo == true ? variantPoint * 2 : variantPoint;
          if (
            countValid !== 0 &&
            countValid % 3 === 0 &&
            isExistEkstraPoint == 0
          ) {
            ekstraPoint =
              isExtraPoint == true
                ? +extraPointCumulative.value + variantPoint
                : ekstraPoint;
          }

          const updateSet: any = {
            point: +userPoint.point + variantPoint,
            updated_at: moment().format('YYYY-MM-DD HH:mm:ss'),
          };

          // Hanya tambahkan count_winner_double_point jika isPromo true
          if (isPromo) {
            updateSet.count_winner_double_point = () =>
              `count_winner_double_point + 1`;
          }

          users = await this.UserRepository.createQueryBuilder('users')
            .update()
            .setQueryRunner(queryRunner)
            .set(updateSet)
            .where('id = :id', { id: user.id })
            .returning(['id', 'point'])
            .execute()
            .then((v: any) => {
              return v.raw[0];
            });

          entries = await queryRunner.manager
            .insert(Entries, {
              userId: user.id,
              hp: user.hp,
              sender: user.hp,
              mediaId: 4,
              rcvd_time: moment().format('YYYY-MM-DD HH:mm:ss'),
              is_valid: 1,
              created_at: nowDate,
              is_win: allocation ? 1 : 0,
              updated_at: nowDate,
              status: 1,
              couponVariantId: existCode.variantId,
              coupon: upperCaseCode,
              totalPoint: variantPoint,
              message: 'Submit Kode Unik Valid',
            })
            .then((v: any) => v.generatedMaps[0]);

          attachment = await queryRunner.manager
            .insert(Attachment, {
              entriesId: entries.id,
              mediaId: 4,
              userId: user.id,
              created_at: nowDate,
              updated_at: nowDate,
              sender: user.hp,
              url: `${urlImage}/${files[0].filename}`,
            })
            .then((v: any) => v.generatedMaps[0]);

          winner = await queryRunner.manager
            .insert(Winner, {
              type: 4,
              entriesId: entries.id,
              userId: user.id,
              created_at: nowDate,
              updated_at: nowDate,
              account_number: user.hp,

              status: allocation ? 1 : 2,
              total: 1,
              masterBrandId: '66b71d06-d996-4cf0-83d1-522de2c6a3a9',
              code_topup: '',
              is_approved: 0,
              is_win: allocation ? 1 : 0,
            })
            .then((v: any) => v.generatedMaps[0]);

          history = await queryRunner.manager
            .insert(History, {
              coupon: upperCaseCode,
              entriesId: entries.id,
              winnerId: null,
              created_at: nowDate,
              updated_at: nowDate,
              point:
                isPromo == true
                  ? variantDoublePoint
                  : isExtraPoint == true &&
                    countValid !== 0 &&
                    countValid % 3 === 0 &&
                    isExistEkstraPoint == 0
                  ? ekstraPoint
                  : variantPoint,
              type: 1,
              userId: user.id,
              desc: `${resCorrect.messageBody}\n${resCorrect.footer}`,
              userRankPeriodeId: null,
              status: 1,
            })
            .then((v: any) => v.generatedMaps[0]);

          await this.couponVariantRepository
            .createQueryBuilder('coupon_variant')
            .update()
            .setQueryRunner(queryRunner)
            .set({
              quantity: () => `quantity - ${1}`,
              updated_at: moment().format('YYYY-MM-DD HH:mm:ss'),
            })
            .where('id = :id', { id: existCode.variantId })
            .returning(['id', 'point'])
            .execute();

          resCorrect.title = resCorrect.title.replace(
            '{{1}}',
            `${
              isPromo == true
                ? variantDoublePoint.toLocaleString()
                : variantPoint.toLocaleString()
            }`,
          );

          ekstraPointWording =
            isExtraPoint == true &&
            countValid != 0 &&
            countValid % 3 == 0 &&
            isExistEkstraPoint == 0
              ? `${extraPointCumulative.script}`
              : '';

          if (allocation) {
            resCorrectLucky.title = resCorrectLucky.title
              .replace(
                '{{1}}',
                `${prizeSubmitCategory.amount.toLocaleString()}`,
              )
              .replace(
                '{{2}}',
                `${
                  isPromo == true
                    ? variantDoublePoint.toLocaleString()
                    : variantPoint.toLocaleString()
                }`,
              );
            responseWinner = `${resCorrectLucky.title}${ekstraPointWording}\n\n${resCorrectLucky.messageBody}\n\n${resCorrectLucky.footer}`;
            isLucky = 1;
          } else if (!allocation) {
            resCorrectUnlucky.title = resCorrectUnlucky.title.replace(
              '{{1}}',
              `${
                isPromo == true
                  ? variantDoublePoint.toLocaleString()
                  : variantPoint.toLocaleString()
              }`,
            );
            responseWinner = `${resCorrectUnlucky.title}${ekstraPointWording}\n\n${resCorrectUnlucky.messageBody}\n\n${resCorrectUnlucky.footer}`;
            isLucky = 0;
          }

          await this.notificationRepository
            .createQueryBuilder('notification')
            .insert()
            .setQueryRunner(queryRunner)
            .values({
              userId: user.id, // Use the id from the saved user
              title: 'Submit Kode Unik',
              prizeId: null,
              created_at: nowDate,
              updated_at: nowDate,
              content: `${responseWinner}`,
              // content: `${resCorrect.title}${ekstraPointWording}${responseWinner}\n\n${resCorrect.messageBody}\n\n${resCorrect.footer}`,
              data: '',
            })
            .execute();

          isValid = 1;
        }
      }

      if (isValid == 1) {
        await this.commonService.uploadToS3(tempFilePath, files[0].filename);

        if (isPromo == true) {
          //insert to transaction special point
          await queryRunner.manager.insert(TSpecialPoint, {
            userId: user.id,
            point: variantPoint,
            createdById: user.id,
            entriesId: entries.id,
            historyId: history.id,
            userSpecialId: submitCodeSpecialIndependence.id,
            created_at: entries.rcvd_time,
            updated_at: entries.rcvd_time,
          });

          //update point user special point
          let updatedSpecialPoint =
            await this.UserRepository.createQueryBuilder('user')
              .update()
              .setQueryRunner(queryRunner)
              .where(`id = :userId`, { userId: user.id })
              .set({
                special_point: () => `special_point+${variantPoint}`,
              })
              .returning(['id', 'special_point'])
              .execute();
        }

        if (
          isExtraPoint == true &&
          countValid !== 0 &&
          countValid % 3 === 0 &&
          isExistEkstraPoint == 0
        ) {
          //insert to transaction special point
          await queryRunner.manager.insert(TSpecialPoint, {
            userId: user.id,
            point: extraPointCumulative.value,
            createdById: user.id,
            entriesId: entries.id,
            historyId: history.id,
            userSpecialId: extraPointCumulative.id,
            created_at: entries.rcvd_time,
            updated_at: entries.rcvd_time,
          });

          //update point user special point
          let updatedSpecialPoint =
            await this.UserRepository.createQueryBuilder('user')
              .update()
              .setQueryRunner(queryRunner)
              .where(`id = :userId`, { userId: user.id })
              .set({
                special_point: () =>
                  `special_point+${extraPointCumulative.value}`,
              })
              .returning(['id', 'special_point'])
              .execute();

          await this.notificationRepository
            .createQueryBuilder('notification')
            .insert()
            .setQueryRunner(queryRunner)
            .values({
              userId: user.id, // Use the id from the saved user
              title: `${ekstraPointTitle}`,
              prizeId: null,
              created_at: nowDate,
              updated_at: nowDate,
              content: `${ekstraPointBody}`,
              data: '',
            })
            .execute();
        }

        if (allocation) {
          await this.winnerRepository
            .createQueryBuilder('winner')
            .update()
            .setQueryRunner(queryRunner)
            .where(`id = :winnerId`, { winnerId: winner.id })
            .set({
              prizeId: prizeSubmitId,
              allocationId: allocation ? allocation.id : null,
              prizeSubmitCategoryId: allocation
                ? allocation.prizeSubmitCategoryId
                : null,
            })
            .execute();

          await this.historyRepository
            .createQueryBuilder('history')
            .update()
            .setQueryRunner(queryRunner)
            .where(`id = :historyId`, { historyId: history.id })
            .set({
              userId: user.id,
              winnerId: winner.id,
              entriesId: entries.id,
              type: 1,
              status: 0,
              coupon: upperCaseCode,
              desc: `Harap pilih hadiah E-Wallet yang kamu inginkan + ${history.point} Poin`,
            })
            .execute();

          await this.allocationRepository
            .createQueryBuilder('allocation')
            .update()
            .setQueryRunner(queryRunner)
            .where(`id = :id`, { id: allocation.id })
            .set({
              status: 1,
              used_date: moment().format('YYYY-MM-DD HH:mm:ss'),
            })
            .execute();

          masterPrizeSubmit = await this.prizeSubmitRepository.find({
            where: {
              prizeSubmitCategoryId: allocation.prizeSubmitCategoryId,
              status: 1,
            },
            select: ['uuid', 'name_sub', 'name'],
          });
        }

        const updatedCoupon =
          await this.couponDBModel.Coupon.Coupon.findOneAndUpdate(
            {
              coupon: upperCaseCode,
              status: 0, // ⛔ hanya update kalau belum dipakai
            },
            {
              $set: {
                status: 1,
                use_date: moment().format('YYYY-MM-DD HH:mm:ss'),
              },
            },
            { new: true },
          );

        if (!updatedCoupon) {
          return {
            statusCode: 400,
            error: 'Bad Request',
            message: 'Kode sudah digunakan oleh request lain',
            data: {
              title: 'Kode Duplikat',
              message: 'Kode unik ini sedang digunakan oleh proses lain.',
            },
          };
        }

        fs.unlinkSync(tempFilePath);
      }

      await queryRunner.commitTransaction();

      if (type && type == 1 && isValid == 1) {
        await this.tryCompleteMission(user, 'SUBMIT_VALID', {
          coupon: upperCaseCode,
        });
      }

      if (
        type &&
        type == 1 &&
        existCode.variantId == parameterMint8 &&
        isValid == 1
      ) {
        await this.tryCompleteMission(user, 'SUBMIT_VALID_MINT_8', {
          coupon: upperCaseCode,
        });
      }

      if (
        type &&
        type == 1 &&
        existCode.variantId == parameterLemonMint8 &&
        isValid == 1
      ) {
        await this.tryCompleteMission(user, 'SUBMIT_VALID_LEMON_MINT_8', {
          coupon: upperCaseCode,
        });
      }
      isTransactionCommitted = true;

      resCorrect.title = resCorrect.title.replace('{{1}}', `${variantPoint}`);

      return {
        statusCode: 201,
        message: `${
          isLucky == 1
            ? resCorrectLucky.messageBody
            : resCorrectUnlucky.messageBody
        }`,
        data: {
          title: `${
            isLucky == 1 ? resCorrectLucky.title : resCorrectUnlucky.title
          }${ekstraPointWording}`,
          message: `${
            isLucky == 1
              ? resCorrectLucky.messageBody
              : resCorrectUnlucky.messageBody
          }`,
          footer: `${
            isLucky == 1 ? resCorrectLucky.footer : resCorrectUnlucky.footer
          }`,
          is_win: allocation ? 1 : 0,
          prizeCategory: allocation ? masterPrizeSubmit : null,
        },
      };
    } catch (err) {
      console.error('Transaction failed:', err);
      return {
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Terjadi kesalahan saat submit kode unik.',
        data: {
          message: 'Internal Server Error.',
        },
      };
    } finally {
      if (!isTransactionCommitted) {
        try {
          await queryRunner.rollbackTransaction();
        } catch (e) {
          console.error('Gagal rollback:', e.message);
        }
      }
      try {
        await queryRunner.release();
      } catch (e) {
        console.error('Gagal release:', e.message);
      }
    }
  }

  async updateCountToZero() {
    try {
      const result = await this.UserRepository.createQueryBuilder()
        .update()
        .set({ count_winner_double_point: 0 })
        .where('count_winner_double_point > :val', { val: 0 })
        .execute();

      const updatedCount = result.affected || 0;

      return {
        updatedCount: updatedCount,
        message: 'Reset count_winner_double_point sukses.',
      };
    } catch (err) {
      throw new BadRequestException(`Something Wrong`, err.mesage);
    }
  }

  async listHistory(params: ListHistoryDTO, user) {
    let { coupon, prizeId, status, rowPerPage, key, page, variantId } = params;

    // yearmonth = yearmonth?.toString() || '';
    coupon = coupon?.toString() || '';
    // limit = +limit || 0;
    page = +page || 0;
    status = +status >= 0 ? +status : -1;
    prizeId = +prizeId || 0;
    rowPerPage = +rowPerPage || 0;

    const firstData = rowPerPage * page;
    let count = await this.historyRepository
      .createQueryBuilder('history')
      .leftJoin('history.entries', 'entries')
      .leftJoin('history.winner', 'winner')
      .leftJoin('winner.prize', 'prize')
      .where(
        `history."userId" = ${user.id}${this._whereCoupon(
          coupon,
        )}${this._prizeWhere(prizeId)}${this._whereStatus(
          status,
        )}${this._variantWhere(prizeId, status, variantId)}${this._keyWhere(
          prizeId,
          status,
          key,
        )}`,
      )
      .getCount();

    const pagination = await this.commonService.pagination(
      page,
      rowPerPage,
      count,
    );
    let history = await this.historyRepository
      .createQueryBuilder('history')
      .leftJoinAndSelect('history.entries', 'entries')
      .leftJoinAndSelect('history.winner', 'winner')
      .leftJoinAndSelect('winner.prize', 'prize')
      .leftJoinAndSelect('winner.prizeSubmit', 'prizeSubmit')
      .select(
        "(CASE WHEN entries.coupon IS NULL THEN '' ELSE entries.coupon END)",
        'coupon',
      )
      .addSelect('entries.is_valid', 'status')
      .addSelect('history.id', 'id')
      .addSelect('winner.id', 'winnerId')
      .addSelect('history.status', 'statusHistory')
      .addSelect('entries.id', 'entriesId')
      .addSelect('winner.is_mystery_box', 'is_mystery_box')
      .addSelect(
        '(CASE WHEN entries.id IS NULL THEN history.created_at ELSE entries.rcvd_time END)',
        'date',
      )
      .addSelect('history.type', 'type')
      .addSelect(
        `(CASE  WHEN history."winnerId" IS NOT NULL 
      AND history."entriesId" IS NOT NULL 
      AND history.status = 1
    THEN CONCAT('E-Wallet ', prizeSubmit.name, ' + ', history.point, ' Poin') WHEN history."winnerId" IS NOT NULL 
      AND history."entriesId" IS NOT NULL 
      AND history.status = 0
    THEN history.desc WHEN history.type = 0 then 'Tukar Point Games' when history.type = 4 then 'Spinning Wheels Games' when history.type = 5 then 'Social Media Games' when history.type = 6 THEN 'Daily Check In' when history.type = 7 THEN 'Daily Mission' when history.type = 8 THEN 'User Birthday' when history.type = 9 THEN 'Registrasi Welcome Point' when prize.id is NULL THEN '' ELSE prize.name END)`,
        'prize',
      )
      .addSelect('history.sn', 'sn')
      .addSelect('history.expired', 'expired')
      .addSelect('prize.typeId', 'prizeType')
      .addSelect('history.point', 'point')
      .addSelect(
        "(CASE WHEN prize.id IS NULL THEN '' ELSE prize.picture END)",
        'picture',
      )
      .addSelect('history.desc', 'historyDesc')
      .addSelect('prize.variantId', 'variantId')
      .addSelect(
        '(CASE WHEN entries."invalidReasonId" IS NOT NULL THEN 0 WHEN winner.id IS NULL THEN 2 ELSE winner.status  END)',
        'prizeStatus',
      )
      .where(
        `history."userId" = ${user.id}${this._whereCoupon(
          coupon,
        )}${this._prizeWhere(prizeId)}${this._whereStatus(
          status,
        )}${this._variantWhere(prizeId, status, variantId)}${this._keyWhere(
          prizeId,
          status,
          key,
        )}`,
      )
      .orderBy('history.id', 'DESC')
      .limit(rowPerPage)
      .offset(firstData)
      .getRawMany();

    history = history.map((v) => {
      v.date = moment(v.date).locale('ID').format('DD MMMM YYYY || HH:mm');
      v.prizeStatusMessage =
        v.winnerId && v.type == 1
          ? 'Sukses'
          : v.prizeStatus == 0
          ? 'Gagal'
          : v.prizeStatus == 1
          ? 'Sedang diproses'
          : v.prizeStatus == 2
          ? 'Sukses'
          : v.prizeStatus == 3
          ? 'Dalam pengiriman'
          : v.prizeStatus == 4
          ? 'Diterima'
          : '-';

      v.expired = moment(v.expired).locale('ID').format('DD-MM-YYYY HH:mm');

      if (v.prizeType === 1 && v.variantId != 5) {
        v.historyDetail = {
          sn: v.sn,
          expired: moment(v.expired).locale('ID').format('DD-MM-YYYY HH:mm'),
        };
      } else {
        v.historyDetail = null;
      }
      return v;
    });

    const query = this.historyRepository
      .createQueryBuilder('history')
      .select('SUM(history.point)', 'total')
      .where('history.userId = :userId', { userId: user.id });

    // Menambahkan kondisi berdasarkan status
    if (status === 1) {
      query.andWhere('history.type IN (:...types)', {
        types: [1, 4, 5, 6, 7, 8, 9],
      });
    } else {
      query.andWhere('history.type NOT IN (:...types)', {
        types: [1, 4, 5, 6, 7, 8, 9],
      });
    }

    // Menambahkan kondisi jika userRankPeriode ada

    // Eksekusi query
    const totalPoint = await query.getRawOne();

    return {
      data: {
        totalPoint: +totalPoint.total,
        data: history,
        totalData: pagination.totalData,
        totalPage: pagination.totalPage,
        dataPerPage: pagination.dataPerPage,
      },
    };
  }

  async listHistoryDetail(id: number, user) {
    const getHistory = await this.historyRepository.findOne({
      where: { id },
      select: [
        'id',
        'winnerId',
        'entriesId',
        'desc',
        'coupon',
        'sn',
        'expired',
        'is_mystery_box',
      ],
    });

    if (getHistory?.expired) {
      getHistory.expired = moment(getHistory.expired)
        .locale('id')
        .format('DD-MM-YYYY HH:mm');
    }

    return getHistory;
  }

  async pointRedeem(body: PointRedeemDTO, user) {
    let { prizeId, typeId, series_number, is_detail } = body;
    let { count } = body;
    let { scriptRedeem, apiTopup, brandId, isTopup, soundProjectTicket } =
      await this.commonService.generalParameter();
    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    const { mysteryBoxSpecial } = masterSpecialPoint;
    const today = moment().tz('Asia/Jakarta');

    count = 1;
    let validationLimit = 0;
    let mysteryBox = 0;
    let dataMystery: {
      prizeId: number;
      getPoint: number;
      percentage: string;
      prize: any;
    } = {
      prizeId: 0,
      getPoint: 0,
      percentage: '',
      prize: {},
    };

    let soundProjectWord = '';
    is_detail = is_detail ? is_detail : 0;

    //success
    let resSuccess: any = await this._scriptText(scriptRedeem, 'redeem');
    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const nowDate = moment();
    const rcvdHour = moment().format('HH:mm:ss');
    const rcvdTime = moment().format('YYYY-MM-DD HH:mm:ss');

    if (count < 0) {
      throw new BadRequestException('Quantity Tidak Boleh 0');
    }

    const firstLimit = await this.transactionLimitationRepository
      .createQueryBuilder('limit')
      .where('limit.userId = :userId', { userId: user.id }) // kalau butuh filter
      .andWhere('limit.description = :desc', { desc: 'REDEEM' })
      .orderBy('limit.rcvd_time', 'ASC')
      .getOne();

    //cek blacklist

    const userBlackList = await this.blackListRepository
      .createQueryBuilder('blacklist')
      .where('blacklist.sender = :sender', { sender: user.hp })
      .andWhere('(blacklist.type = :type1 OR blacklist.type = :type2)', {
        type1: 1,
        type2: 3,
      })
      .getOne();

    try {
      if (userBlackList) {
        throw new BadRequestException(
          'Silahkan Hubungi Customer Service Lebih Lanjut',
        );
      }

      await this.rateLimiterService.consume(user.id.toString(), 3);

      let prizeQuery = this.prizeRepository
        .createQueryBuilder('prize')
        .leftJoinAndSelect('prize.voucher', 'voucher')
        .leftJoinAndSelect('prize.prizeDetail', 'prizeDetail') // LEFT JOIN ke prizeDetail
        .setQueryRunner(queryRunner)
        .select([
          'prize.id',
          'prize.uuid',
          'prize.amount',
          'prize.name',
          'prize.typeId',
          'prize.isTopup',
          'prize.categoryId',
          'prize.voucherId',
          'prize.history_desc',
          'prize.prize_reply',
          'prize.topupType',
          'prize.point',
          'prize.discount_point',
          'prize.startDiscountTime',
          'prize.endDiscountTime',
          'prize.textUrl',
          'prize.picture',
          'prize.codes',
          'voucher.code',
          'prizeDetail.id',
          'prizeDetail.uuid', // pastikan uuid dari prizeDetail ikut dipilih
          'prizeDetail.quantity',
          'prizeDetail.description',
          'prizeDetail.start_time',
          'prizeDetail.end_time',
        ]);

      // Kondisi WHERE tergantung is_detail
      if (is_detail === 1) {
        prizeQuery = prizeQuery.where(
          'prizeDetail.uuid = :prizeId AND prize.typeId = :typeId',
          {
            prizeId,
            typeId,
          },
        );
      } else {
        prizeQuery = prizeQuery.where(
          'prize.uuid = :prizeId AND prize.typeId = :typeId',
          {
            prizeId,
            typeId,
          },
        );
      }

      const prize = await prizeQuery.getRawOne();

      if (!prize) {
        throw new BadRequestException('Prize Tidak Ditemukan');
      }

      const checkSchedule = await this.prizeScheduleRepository.find({
        where: { prizeId: prize.prize_id, status: 1 },
        order: { id: 'DESC' },
      });

      let activeSchedule = null;

      if (checkSchedule.length > 0) {
        activeSchedule = checkSchedule.find((schedule) => {
          const start = moment(schedule.start_time).tz('Asia/Jakarta');
          const end = moment(schedule.end_time).tz('Asia/Jakarta');
          return today.isBetween(start, end, 'second', '[]');
        });
      }

      let prizePointNormal = 0;

      let checkAllocationMap: any = null;
      if (prize.prize_typeId === 5) {
        mysteryBox = 1;

        const mysteryBoxes = await this.mysteryBoxRepository.find({
          select: ['id', 'prizeId', 'getPoint', 'percentage'],
          relations: ['prize'],
        });

        let selectedBox: any = null;
        let checkJackpot: any = null;

        // ⬇️ Lakukan pengundian sampai ketemu prize yang belum pernah dimenangkan
        do {
          const random = Math.random(); // 0 - 1
          let cumulative = 0;

          for (const box of mysteryBoxes) {
            cumulative += Number(box.percentage);
            if (random <= cumulative) {
              selectedBox = box;
              break;
            }
          }

          if (!selectedBox) {
            selectedBox = mysteryBoxes[mysteryBoxes.length - 1]; // fallback terakhir
          }

          // 🔎 Cek apakah user sudah pernah menang hadiah ini
          checkJackpot = await this.winnerRepository.findOne({
            where: {
              userId: user.id,
              prizeId: selectedBox.prizeId,
              is_mystery_box: 1,
            },
          });

          // 🔎 Cek apakah masih ada allocation aktif
          checkAllocationMap = await this.allocationRepository
            .createQueryBuilder('allocation')
            .where(
              "allocation.prizeId = :prizeId AND allocation.status = :status AND to_char(allocation.allocation_date,'YYYY-MM-DD HH24:MI:SS') <= :rcvdTime",
              {
                prizeId: selectedBox.prizeId,
                status: 0,
                rcvdTime: rcvdTime,
              },
            )
            .getOne();

          // ⚙️ Reroll hanya kalau:
          // - selectedBox.prizeId === 21, DAN
          // - (checkJackpot ADA) ATAU (checkJackpot TIDAK ADA tapi checkAllocationMap TIDAK ADA)
        } while (
          selectedBox.prizeId === 21 &&
          (checkJackpot || !checkAllocationMap)
        );

        // ✅ Setelah lolos (nggak kena kondisi di atas)
        dataMystery = {
          prizeId: selectedBox.prizeId,
          getPoint: selectedBox.getPoint,
          percentage: Number(selectedBox.percentage).toFixed(4),
          prize: selectedBox.prize,
        };
      }

      const prizeSettings = await this.prizeSettingRepository
        .createQueryBuilder('PrizeSetting')
        .innerJoinAndSelect('PrizeSetting.prize', 'prize')
        .where(
          ':rcvdHour BETWEEN PrizeSetting.startTime AND PrizeSetting.endTime AND PrizeSetting.status = 1 AND PrizeSetting.prizeId = :prizeId AND PrizeSetting.is_mystery_box = :mysteryBox',
          {
            rcvdHour,
            prizeId: mysteryBox == 0 ? prize.prize_id : dataMystery.prizeId,
            mysteryBox: mysteryBox,
          },
        )
        .orderBy('PrizeSetting.sort', 'ASC')
        .getOne();

      if (prizeSettings) {
        validationLimit = await this._validasiLimit(
          prizeSettings,
          user.id,
          mysteryBox,
        );
        if (validationLimit == 0) {
          throw new BadRequestException(
            `Anda sudah mencapai batas penukaran Mystery Box hari ini.
Penukaran Mystery Box hanya bisa dilakukan maksimal 3 kali per hari.

Yuk, tukarkan poin Anda dengan hadiah menarik lainnya!`,
          );
        }
      }

      if (is_detail == 1) {
        soundProjectWord = soundProjectTicket
          .replace('{{1}}', prize.prizeDetail_description)
          .replace(
            '{{2}}',
            moment(prize.prizeDetail_start_time).format('DD MMMM YYYY'),
          );
      }

      let voucher: Voucher = null;
      let isApproved = 0;
      let content = '';

      let totalPointWillRedeem = 0;

      const now = moment(); // waktu sekarang pakai moment
      const isDiscountTime =
        now.isSameOrAfter(moment(prize.prize_startDiscountTime)) &&
        now.isSameOrBefore(moment(prize.prize_endDiscountTime));

      if (isDiscountTime) {
        totalPointWillRedeem = prize.prize_discount_point * count;
      } else {
        totalPointWillRedeem = activeSchedule
          ? activeSchedule.point * count
          : prize.prize_point * count;
      }

      const userData = await this.UserRepository.createQueryBuilder('user')
        .where('user.id = :userId', { userId: user.id })
        .setQueryRunner(queryRunner)
        .select(['user.point', 'user.special_point'])
        .getOne();

      if (!userData) {
        if (firstLimit) {
          const limitStart = moment(firstLimit.rcvd_time);
          const limitEnd = limitStart.clone().add(5, 'minutes');

          // Cek apakah waktu sekarang sudah lebih dari 5 menit
          if (nowDate.isAfter(limitEnd)) {
            // Hapus data hanya kalau sudah lebih dari 5 menit
            await this.transactionLimitationRepository
              .createQueryBuilder()
              .delete()
              .where('userId = :userId AND description = :desc', {
                userId: user.id,
                desc: 'REDEEM',
              })
              .execute();

            // Insert data baru setelah hapus data lama
            await this.transactionLimitationRepository.save({
              userId: user.id,
              rcvd_time: nowDate.toDate(),
              description: 'REDEEM',
            });
          } else {
            // Masih dalam jendela waktu 5 menit, cek transaksi yang ada
            const transactionsInWindow =
              await this.transactionLimitationRepository
                .createQueryBuilder('limit')
                .where(
                  'limit.rcvd_time BETWEEN :start AND :end AND limit.userId = :userId AND limit.description = :desc',
                  {
                    start: limitStart.toDate(),
                    end: limitEnd.toDate(),
                    userId: user.id,
                    desc: 'REDEEM',
                  },
                )
                .getCount();

            if (transactionsInWindow < 5) {
              // Insert transaksi baru
              await this.transactionLimitationRepository.save({
                userId: user.id,
                rcvd_time: nowDate.toDate(),
                description: 'REDEEM',
              });
            } else {
              // Jika sudah 5, masukkan ke blacklist
              const userBlackList = await this.blackListRepository
                .createQueryBuilder('blacklist')
                .where('blacklist.sender = :sender', { sender: user.hp })
                .andWhere(
                  '(blacklist.type = :type1 OR blacklist.type = :type2)',
                  {
                    type1: 1,
                    type2: 3,
                  },
                )
                .getOne();

              if (!userBlackList) {
                // Kalau belum ada, insert baru
                await this.blackListRepository.save({
                  name: user.name,
                  sender: user.hp,
                  userId: user.id,
                  type: 3,
                });
              } else if (userBlackList.type === 2) {
                // Kalau udah ada dan type-nya 3, update jadi 1
                await this.blackListRepository.update(userBlackList.id, {
                  type: 1,
                });
              }

              throw new BadRequestException(
                'Silahkan Hubungi Customer Service Lebih Lanjut.',
              );
            }
          }
        } else {
          // Jika belum ada transaksi sebelumnya, insert pertama kali
          await this.transactionLimitationRepository.save({
            userId: user.id,
            rcvd_time: nowDate.toDate(),
            description: 'REDEEM',
          });
        }
        throw new BadRequestException('User tidak ditemukan');
      }

      const totalPoint = userData.point + userData.special_point; // Akumulasi total point

      if (totalPoint < totalPointWillRedeem) {
        if (firstLimit) {
          const limitStart = moment(firstLimit.rcvd_time);
          const limitEnd = limitStart.clone().add(5, 'minutes');

          // Cek apakah waktu sekarang sudah lebih dari 5 menit
          if (nowDate.isAfter(limitEnd)) {
            // Hapus data hanya kalau sudah lebih dari 5 menit
            await this.transactionLimitationRepository
              .createQueryBuilder()
              .delete()
              .where('userId = :userId AND description = :desc', {
                userId: user.id,
                desc: 'REDEEM',
              })
              .execute();

            // Insert data baru setelah hapus data lama
            await this.transactionLimitationRepository.save({
              userId: user.id,
              rcvd_time: nowDate.toDate(),
              description: 'REDEEM',
            });
          } else {
            // Masih dalam jendela waktu 5 menit, cek transaksi yang ada
            const transactionsInWindow =
              await this.transactionLimitationRepository
                .createQueryBuilder('limit')
                .where(
                  'limit.rcvd_time BETWEEN :start AND :end AND limit.userId = :userId AND limit.description = :desc',
                  {
                    start: limitStart.toDate(),
                    end: limitEnd.toDate(),
                    userId: user.id,
                    desc: 'REDEEM',
                  },
                )
                .getCount();

            if (transactionsInWindow < 5) {
              // Insert transaksi baru
              await this.transactionLimitationRepository.save({
                userId: user.id,
                rcvd_time: nowDate.toDate(),
                description: 'REDEEM',
              });
            } else {
              // Jika sudah 5, masukkan ke blacklist
              const userBlackList = await this.blackListRepository
                .createQueryBuilder('blacklist')
                .where('blacklist.sender = :sender', { sender: user.hp })
                .andWhere(
                  '(blacklist.type = :type1 OR blacklist.type = :type2)',
                  {
                    type1: 1,
                    type2: 3,
                  },
                )
                .getOne();

              if (!userBlackList) {
                // Kalau belum ada, insert baru
                await this.blackListRepository.save({
                  name: user.name,
                  sender: user.hp,
                  userId: user.id,
                  type: 3,
                });
              } else if (userBlackList.type === 2) {
                // Kalau udah ada dan type-nya 3, update jadi 1
                await this.blackListRepository.update(userBlackList.id, {
                  type: 1,
                });
              }

              throw new BadRequestException(
                'Silahkan Hubungi Customer Service Lebih Lanjut.',
              );
            }
          }
        } else {
          // Jika belum ada transaksi sebelumnya, insert pertama kali
          await this.transactionLimitationRepository.save({
            userId: user.id,
            rcvd_time: nowDate.toDate(),
            description: 'REDEEM',
          });
        }
        throw new BadRequestException('Point Tidak Cukup');
      }

      if (userData.point >= totalPointWillRedeem) {
        // Jika point cukup, hanya kurangi dari point
        await this.UserRepository.createQueryBuilder('user')
          .update()
          .set({ point: () => `point - ${totalPointWillRedeem}` })
          .setQueryRunner(queryRunner)
          .where('id = :userId', { userId: user.id })
          .execute();
      } else {
        // Jika point kurang, habiskan point lalu kurangi sisanya dari special_point
        const remaining = totalPointWillRedeem - userData.point;

        await this.UserRepository.createQueryBuilder('user')
          .update()
          .set({
            point: 0, // Habisin point dulu
            special_point: () => `special_point - ${remaining}`, // Kurangi sisanya dari special_point
          })
          .setQueryRunner(queryRunner)
          .where('id = :userId', { userId: user.id })
          .execute();
      }

      const updatePrizeQuantity = await this.prizeRepository
        .createQueryBuilder('prize')
        .update()
        .set({ quantity: () => `quantity - ${count}` })
        .where('prize.id = :prizeId AND quantity >= :quantity', {
          prizeId: prize.prize_id,
          quantity: count,
        })
        .setQueryRunner(queryRunner)
        .execute();

      if (is_detail == 1) {
        const updatePrizeDetailQty = await this.prizeDetailRepository
          .createQueryBuilder('prize_detail')
          .update()
          .set({ quantity: () => `quantity - ${count}` })
          .where('prize_detail.uuid = :prizeId AND quantity >= :quantity', {
            prizeId: prizeId,
            quantity: count,
          })
          .setQueryRunner(queryRunner)
          .execute();

        if (updatePrizeDetailQty.affected < 1) {
          if (firstLimit) {
            const limitStart = moment(firstLimit.rcvd_time);
            const limitEnd = limitStart.clone().add(5, 'minutes');

            // Cek apakah waktu sekarang sudah lebih dari 5 menit
            if (nowDate.isAfter(limitEnd)) {
              // Hapus data hanya kalau sudah lebih dari 5 menit
              await this.transactionLimitationRepository
                .createQueryBuilder()
                .delete()
                .where('userId = :userId AND description = :desc', {
                  userId: user.id,
                  desc: 'REDEEM',
                })
                .execute();

              // Insert data baru setelah hapus data lama
              await this.transactionLimitationRepository.save({
                userId: user.id,
                rcvd_time: nowDate.toDate(),
                description: 'REDEEM',
              });
            } else {
              // Masih dalam jendela waktu 5 menit, cek transaksi yang ada
              const transactionsInWindow =
                await this.transactionLimitationRepository
                  .createQueryBuilder('limit')
                  .where(
                    'limit.rcvd_time BETWEEN :start AND :end AND limit.userId = :userId AND limit.description = :desc',
                    {
                      start: limitStart.toDate(),
                      end: limitEnd.toDate(),
                      userId: user.id,
                      desc: 'REDEEM',
                    },
                  )
                  .getCount();

              if (transactionsInWindow < 5) {
                // Insert transaksi baru
                await this.transactionLimitationRepository.save({
                  userId: user.id,
                  rcvd_time: nowDate.toDate(),
                  description: 'REDEEM',
                });
              } else {
                // Jika sudah 5, masukkan ke blacklist
                const userBlackList = await this.blackListRepository
                  .createQueryBuilder('blacklist')
                  .where('blacklist.sender = :sender', {
                    sender: user.hp,
                  })
                  .andWhere(
                    '(blacklist.type = :type1 OR blacklist.type = :type2)',
                    {
                      type1: 1,
                      type2: 3,
                    },
                  )
                  .getOne();

                if (!userBlackList) {
                  // Kalau belum ada, insert baru
                  await this.blackListRepository.save({
                    name: user.name,
                    sender: user.hp,
                    userId: user.id,
                    type: 3,
                  });
                } else if (userBlackList.type === 2) {
                  // Kalau udah ada dan type-nya 3, update jadi 1
                  await this.blackListRepository.update(userBlackList.id, {
                    type: 1,
                  });
                }

                throw new BadRequestException(
                  'Silahkan Hubungi Customer Service Lebih Lanjut.',
                );
              }
            }
          } else {
            // Jika belum ada transaksi sebelumnya, insert pertama kali
            await this.transactionLimitationRepository.save({
              userId: user.id,
              rcvd_time: nowDate.toDate(),
              description: 'REDEEM',
            });
          }

          throw new BadRequestException(
            'Saat ini hadiah yang ingin kamu tukarkan tidak tersedia. Kamu masih bisa menukarkan Point dengan hadiah lainnya atau cek secara berkala untuk melihat apakah hadiah yang kamu inginkan sudah tersedia',
          );
        }
      }

      if (updatePrizeQuantity.affected < 1) {
        if (firstLimit) {
          const limitStart = moment(firstLimit.rcvd_time);
          const limitEnd = limitStart.clone().add(5, 'minutes');

          // Cek apakah waktu sekarang sudah lebih dari 5 menit
          if (nowDate.isAfter(limitEnd)) {
            // Hapus data hanya kalau sudah lebih dari 5 menit
            await this.transactionLimitationRepository
              .createQueryBuilder()
              .delete()
              .where('userId = :userId AND description = :desc', {
                userId: user.id,
                desc: 'REDEEM',
              })
              .execute();

            // Insert data baru setelah hapus data lama
            await this.transactionLimitationRepository.save({
              userId: user.id,
              rcvd_time: nowDate.toDate(),
              description: 'REDEEM',
            });
          } else {
            // Masih dalam jendela waktu 5 menit, cek transaksi yang ada
            const transactionsInWindow =
              await this.transactionLimitationRepository
                .createQueryBuilder('limit')
                .where(
                  'limit.rcvd_time BETWEEN :start AND :end AND limit.userId = :userId AND limit.description = :desc',
                  {
                    start: limitStart.toDate(),
                    end: limitEnd.toDate(),
                    userId: user.id,
                    desc: 'REDEEM',
                  },
                )
                .getCount();

            if (transactionsInWindow < 5) {
              // Insert transaksi baru
              await this.transactionLimitationRepository.save({
                userId: user.id,
                rcvd_time: nowDate.toDate(),
                description: 'REDEEM',
              });
            } else {
              // Jika sudah 5, masukkan ke blacklist
              const userBlackList = await this.blackListRepository
                .createQueryBuilder('blacklist')
                .where('blacklist.sender = :sender', { sender: user.hp })
                .andWhere(
                  '(blacklist.type = :type1 OR blacklist.type = :type2)',
                  {
                    type1: 1,
                    type2: 3,
                  },
                )
                .getOne();

              if (!userBlackList) {
                // Kalau belum ada, insert baru
                await this.blackListRepository.save({
                  name: user.name,
                  sender: user.hp,
                  userId: user.id,
                  type: 3,
                });
              } else if (userBlackList.type === 2) {
                // Kalau udah ada dan type-nya 3, update jadi 1
                await this.blackListRepository.update(userBlackList.id, {
                  type: 1,
                });
              }

              throw new BadRequestException(
                'Silahkan Hubungi Customer Service Lebih Lanjut.',
              );
            }
          }
        } else {
          // Jika belum ada transaksi sebelumnya, insert pertama kali
          await this.transactionLimitationRepository.save({
            userId: user.id,
            rcvd_time: nowDate.toDate(),
            description: 'REDEEM',
          });
        }

        throw new BadRequestException(
          'Saat ini hadiah yang ingin kamu tukarkan tidak tersedia. Kamu masih bisa menukarkan Point dengan hadiah lainnya atau cek secara berkala untuk melihat apakah hadiah yang kamu inginkan sudah tersedia',
        );
      }

      if (checkAllocationMap && checkAllocationMap.id) {
        //update allocation
        await this.allocationRepository
          .createQueryBuilder('allocation')
          .update()
          .set({
            status: 1,
            used_date: moment().format('YYYY-MM-DD HH:mm:ss'),
          })
          .where('id = :id AND status = :status', {
            id: checkAllocationMap.id,
            status: 0,
          })
          .execute();
      }

      const winner = await this.winnerRepository
        .createQueryBuilder('winner')
        .insert()
        .values({
          prizeId: mysteryBox == 0 ? prize.prize_id : dataMystery.prizeId,
          type:
            mysteryBox == 0
              ? prize.prize_topupType
              : dataMystery.prize.topupType,
          amount:
            mysteryBox == 0 ? prize.prize_amount : dataMystery.prize.amount,
          voucherId: prize.prize_voucherId,
          allocationId: checkAllocationMap ? checkAllocationMap.id : null,
          userId: user.id,
          prizeDetailId: prize.prizeDetail_id,
          account_number:
            prizeId == '363aa883-a8f6-4086-884c-ace43a9fe68c'
              ? series_number
              : user.hp,
          status: 1,
          total: count,
          masterBrandId: '66b71d06-d996-4cf0-83d1-522de2c6a3a9',
          code_topup:
            mysteryBox == 0 ? prize.prize_codes : dataMystery.prize.codes || '',
          is_approved: isApproved,
          is_mystery_box: mysteryBox,
        })
        .setQueryRunner(queryRunner)
        .execute();

      let newTitle =
        mysteryBox == 1 && dataMystery.getPoint > 0
          ? `${dataMystery.prize.name} dan ${dataMystery.getPoint} Point dari Mystery Box`
          : mysteryBox == 1 && dataMystery.getPoint == 0
          ? dataMystery.prize.name
          : prize.prize_name;

      resSuccess.title = resSuccess.title
        .replace(
          '{{1}}',
          isDiscountTime
            ? prize.prize_discount_point.toLocaleString()
            : activeSchedule
            ? activeSchedule.point.toLocaleString()
            : prize.prize_point.toLocaleString(),
        )
        .replace('{{2}}', newTitle);

      content = `${resSuccess.title + soundProjectWord}\n\n${
        mysteryBox == 0
          ? prize.prize_prize_reply
          : dataMystery.prize.prize_reply
      }\n\n${resSuccess.messageBody}\n\n${resSuccess.footer}`;

      const insertHistoryPrize = await this.historyRepository
        .createQueryBuilder('history')
        .insert()
        .setQueryRunner(queryRunner)
        .values({
          coupon: '',
          entriesId: null,
          winnerId: winner.generatedMaps[0].id,
          point: -totalPointWillRedeem,
          type: 3,
          userId: user.id,
          desc:
            mysteryBox == 0
              ? prize.prize_prize_reply
              : dataMystery.prize.prize_reply,
          userRankPeriodeId: null,
          is_mystery_box: mysteryBox,
          status: 1,
        })
        .setQueryRunner(queryRunner)
        .execute();

      if (typeId != 1 || dataMystery?.prize.typeId != 1) {
        await this.notificationRepository
          .createQueryBuilder('notification')
          .insert()
          .setQueryRunner(queryRunner)
          .values({
            userId: user.id,
            title: mysteryBox == 0 ? prize.prize_name : dataMystery.prize.name,
            prizeId: mysteryBox == 0 ? prize.prize_id : dataMystery.prize.id,
            content: content,
            data: '',
          })
          .setQueryRunner(queryRunner)
          .execute();
      }

      if (mysteryBox == 1 && dataMystery.getPoint > 0) {
        //insert history point
        const insertHistoryPoint = await this.historyRepository
          .createQueryBuilder('history')
          .insert()
          .setQueryRunner(queryRunner)
          .values({
            coupon: '',
            entriesId: null,
            winnerId: winner.generatedMaps[0].id,
            point: dataMystery.getPoint,
            type: 1,
            userId: user.id,
            desc: 'Mystery Box',
            userRankPeriodeId: null,
            is_mystery_box: mysteryBox,
            status: 1,
          })
          .setQueryRunner(queryRunner)
          .execute();
        //insert tspecialpoint
        await this.transactionSpecialPointRepository
          .createQueryBuilder('t_special_point')
          .setQueryRunner(queryRunner)
          .insert()
          .values({
            userId: user.id,
            point: dataMystery.getPoint,
            historyId: insertHistoryPoint.generatedMaps[0].id,
            userSpecialId: mysteryBoxSpecial,
          })
          .execute();

        //update point user special point
        await this.UserRepository.createQueryBuilder('user')
          .update()
          .setQueryRunner(queryRunner)
          .where(`id = :userId`, { userId: user.id })
          .set({
            special_point: () => `special_point+${dataMystery.getPoint}`,
          })
          .returning(['id', 'special_point'])
          .execute();
      }

      await queryRunner.commitTransaction();

      const body = {
        winnerId: winner.generatedMaps[0].id,
        brandId: brandId,
        userId: +isTopup,
        isTopup: 1,
      };

      try {
        const topup = await axios.post(`${apiTopup}`, body);
        // Hanya log data yang penting
      } catch (error) {
        if (error.response) {
          console.error('Response Error:', error.response.data);
          console.error('Status:', error.response.status);
        }
      }

      await this.redeemQueue.add(
        { typeId, prizeId, user, point: +totalPointWillRedeem },
        {
          attempts: 10, // If job fails it will retry till 5 times
          backoff: 5, // static 5 sec delay between retry,
          timeout: 60000,
          removeOnComplete: {
            age: 604800,
            count: 100000,
          },
        },
      );

      return {
        data: {
          title: resSuccess.title,
          message: resSuccess.messageBody,
          footer: resSuccess.footer,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error?.response, error?.status);
    } finally {
      await queryRunner.release();
    }
  }

  async myPoint(user) {
    const myPoint = await this.UserRepository.findOne({
      where: { id: user.id },
      select: ['point', 'special_point'],
    });

    return myPoint;
  }

  async birthday() {
    let { birthdaypoint, birthdaywording } =
      await this.commonService.generalParameter();

    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    const { userBirthday } = masterSpecialPoint;
    const now = moment().format('MM-DD');
    const nowDate = moment().format('YYYY-MM-DD HH:mm:ss');

    const users = await this.UserRepository.find({
      where: {
        status: 1,
        birthdate: Raw((alias) => `TO_CHAR(${alias}, 'MM-DD') = '${now}'`),
      },
      order: { id: 'ASC' },
    });

    if (!users) {
      return 'Tidak ada yang berulang tahun hari ini!';
    }

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      if (users) {
        for (let index = 0; index < users.length; index++) {
          const element = users[index];

          // Salinan agar tidak merusak nilai awal
          let tempBirthdayWording = birthdaywording;

          tempBirthdayWording = tempBirthdayWording.replace(
            '{{1}}',
            element.fullname,
          );
          tempBirthdayWording = tempBirthdayWording.replace(
            '{{2}}',
            birthdaypoint,
          );

          await this.UserRepository.createQueryBuilder('users')
            .update()
            .setQueryRunner(queryRunner)
            .set({
              special_point:
                Number(element.special_point) + Number(birthdaypoint),

              updated_at: moment().format('YYYY-MM-DD HH:mm:ss'),
            })
            .where('id = :id', { id: element.id })
            .returning(['id', 'point'])
            .execute()
            .then((v: any) => {
              return v.raw[0];
            });

          const historys = await this.historyRepository.insert({
            point: userBirthday.value,
            type: 8,
            desc: 'User Birthday',
            userId: element.id,
          });

          await this.transactionSpecialPointRepository.insert({
            userId: element.id,
            point: userBirthday.value,
            userSpecialId: userBirthday.id,
            historyId: historys.generatedMaps[0].id,
          });

          await this.notificationRepository
            .createQueryBuilder('notification')
            .insert()
            .setQueryRunner(queryRunner)
            .values({
              userId: element.id, // Use the id from the saved user
              title: 'Ulang Tahun',
              prizeId: null,
              created_at: nowDate,
              updated_at: nowDate,
              content: `${tempBirthdayWording}`,
              data: '',
            })
            .execute();
        }

        await queryRunner.commitTransaction();

        return `Ada ${users.length} yang berulang tahun hari ini!`;
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error?.response, error?.status);
    } finally {
      await queryRunner.release();
    }

    return users;
  }

  async updateUser(params: UserUpdateDTO, user) {
    const { dataEdit, field } = params;
    if (field === 'picture') {
      const filename = `${moment().unix()}${await this.commonService.randString(
        10,
        '1234567890QWERTYUIOPLKJHGFDSAZXCVBNM',
        '',
      )}.jpg`;
      let picture = await this.commonService.base64ToFile(
        dataEdit,
        `/${user.hp}`,
        filename,
      );
      await this.UserRepository.update({ id: user.id }, { picture });
    }
  }

  async shareMedia(user) {
    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();

    const now = moment().format('YYYY-MM-DD'); // contoh: 2025-08-28
    const startOfDay = moment(now).startOf('day').toDate(); // 2025-08-28 00:00:00
    const endOfDay = moment(now).endOf('day').toDate(); // 2025-08-28 23:59:59

    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    const { wheelSocialMedia } = masterSpecialPoint;
    await queryRunner.startTransaction();
    try {
      const shareMediaPerDay = await this.transactionSpecialPointRepository
        .createQueryBuilder('transaction')
        .where('transaction.userId = :userId', { userId: user.id })
        .andWhere('transaction.created_at BETWEEN :start AND :end', {
          start: startOfDay,
          end: endOfDay,
        })
        .andWhere('transaction.userSpecialId = :userSpecialId', {
          userSpecialId: wheelSocialMedia.id,
        })
        .getCount();

      if (shareMediaPerDay >= 1) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'failed',
          data: {
            id: null,
            picture: '',
            name: null,
            title: 'Kesempatan Share hari ini telah habis.',
            desc: 'Kamu sudah menggunakan 1 kesempatan share social media hari ini. Coba lagi besok untuk kesempatan menang lebih banyak hadiah menarik!',
            isTopup: null,
            getPoint: null,
            message: 'failed',
          },
        });
      }

      const historyInsert = await queryRunner.manager
        .createQueryBuilder()
        .insert()
        .into('history') // atau pakai entity: History
        .values({
          point: wheelSocialMedia.value,
          type: 5,
          userId: user.id,
          desc: 'Social Media Games',
        })
        .execute();

      const historyId = historyInsert.identifiers[0].id;

      const specialPoint = await queryRunner.manager
        .createQueryBuilder()
        .insert()
        .into(TSpecialPoint) // atau entity: TransactionSpecialPoint
        .values({
          userId: user.id,
          point: wheelSocialMedia.value,
          userSpecialId: wheelSocialMedia.id,
          historyId: historyId,
        })
        .execute();

      const updateSpecialPoint = await this.UserRepository.createQueryBuilder()
        .update()
        .set({
          special_point: () => `special_point + ${wheelSocialMedia.value}`,
        })
        .where('id = :userId', { userId: user.id })
        .setQueryRunner(queryRunner)
        .execute();

      await queryRunner.commitTransaction();
      return {
        id: null,
        picture: '',
        name: null,
        title: 'Misi Berhasil!',
        desc: 'Kamu berhasil menyelesaikan misi harian dan mendapatkan 1 poin extra dari Hexos! Terus kumpulin poin setiap hari dan menangkan hadiahnya!',
        isTopup: null,
        getPoint: 1,
        message: 'success',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error?.response, error?.status);
    } finally {
      await queryRunner.release();
    }
  }

  private async _randWheel(
    userId: number,
    accountNumber: string,
    queryRunner?: QueryRunner,
    age?: number,
  ) {
    let { totalWheel, totalPoint, totalUserPoint, totalUserWheel } =
      await this._updateWheelCounting(userId, queryRunner);

    const {
      jackpot_wheel,
      jackpot_point,
      wheel_winner1,
      wheel_winner2,
      wheel_winner3,
    } = await this.commonService.generalParameter();

    let prize: any = null;

    // 1. Cek Jackpot
    if (totalWheel > 0 && totalWheel % +jackpot_wheel === 0) {
      // Jackpot otomatis
      prize = await queryRunner.manager
        .query(
          `SELECT * FROM "prize"
       WHERE "get_point" = 10 AND "typeId" = 4
       LIMIT 1`,
        )
        .then((v) => v?.[0] || null);
    } else {
      // 2. Pilih antara 1 Point (70%) dan 2 Point (30%)
      const rand = Math.random(); // 0 - 1
      let targetPoint: number;

      if (rand <= 0.5) {
        // 50% pertama
        targetPoint = wheel_winner1;
      } else if (rand <= 0.85) {
        // 35% berikutnya (0.5 - 0.85)
        targetPoint = wheel_winner2;
      } else {
        // 15% terakhir (0.85 - 1.0)
        targetPoint = wheel_winner3;
      }

      prize = await queryRunner.manager
        .query(
          `SELECT * FROM "prize"
       WHERE "get_point" = $1 AND "typeId" = 4
       LIMIT 1`,
          [targetPoint],
        )
        .then((v) => v?.[0] || null);
    }

    if (!prize) {
      throw new BadRequestException('Prize not found');
    }

    // Simpan pemenang
    const winner = await this.winnerRepository
      .createQueryBuilder('winner')
      .insert()
      .values({
        userId,
        prizeId: prize.id,
        amount: prize.amount,
        type: 5,
        status: 2,
        code_topup: '',
        masterBrandId: '66b71d06-d996-4cf0-83d1-522de2c6a3a9',
        total: 1,
        account_number: accountNumber,
      })
      .setQueryRunner(queryRunner)
      .execute();

    return {
      id: winner.generatedMaps[0].id,
      prize: {
        id: prize.id,
        picture: prize.picture,
        name: prize.name,
        title: prize.history_desc,
        desc: prize.prize_reply,
        isTopup: prize.isTopup,
        getPoint: prize.get_point,
      },
    };
  }

  private async _updateWheelCounting(userId, queryRunner?: QueryRunner) {
    let { maxTotalWheel, maxTotalWheelPoint, wheelPoint } =
      await this.commonService.generalParameter();
    let lotteryGlobal = await this.lotteryGlobalRepository
      .createQueryBuilder('lotteryGlobal')
      .limit(1)
      .select(['lotteryGlobal.id', 'lotteryGlobal.total_wheel'])
      .setQueryRunner(queryRunner)
      .getMany()
      .then((v) => v?.[0] || null);
    if (!lotteryGlobal) {
      throw new InternalServerErrorException('', 'Serrver Not Yet Ready');
    }
    const updateWheel = await this.lotteryGlobalRepository
      .createQueryBuilder('lotteryGlobal')
      .update()
      .set({
        total_wheel: () =>
          `(CASE WHEN total_wheel+1 > ${maxTotalWheel} THEN 1 ELSE total_wheel+1 END)`,
        total_point: () =>
          `(CASE WHEN total_point+${wheelPoint}>${maxTotalWheelPoint} THEN ${wheelPoint} ELSE total_point+${wheelPoint} END)`,
      })
      .where('id = :loterryGlobalId', {
        loterryGlobalId: lotteryGlobal.id,
      })
      .setQueryRunner(queryRunner)
      .returning(['total_wheel', 'total_point'])
      .execute();

    if (updateWheel.affected < 1) {
      throw new BadRequestException('Failed To Update');
    }
    let lotteryUser = await this.lotteryUserRepository
      .createQueryBuilder('lotteryUser')
      .where('lotteryUser.userId = :userId', { userId })
      .select(['lotteryUser.id'])
      .setQueryRunner(queryRunner)
      .getOne();
    if (!lotteryUser) {
      lotteryUser = await this.lotteryUserRepository
        .createQueryBuilder('lotteryUser')
        .insert()
        .values({
          total_wheel: 0,
          userId,
          createdById: userId,
        })
        .setQueryRunner(queryRunner)
        .execute()
        .then((v: any) => v.generatedMaps[0]);
    }
    const updateUserWheel = await this.lotteryUserRepository
      .createQueryBuilder('lotteryUser')
      .update()
      .set({
        total_wheel: () =>
          `(CASE WHEN total_wheel+1 > ${maxTotalWheel} THEN 1 ELSE total_wheel+1 END)`,
        total_point: () => `total_point+${wheelPoint}`,
      })
      .where('id = :id', { id: lotteryUser.id })
      .setQueryRunner(queryRunner)
      .returning(['total_wheel', 'total_point'])
      .execute();
    return {
      totalWheel: updateWheel?.raw[0]?.total_wheel,
      totalPoint: updateWheel?.raw[0]?.total_point,
      totalUserWheel: updateUserWheel?.raw[0]?.total_wheel,
      totalUserPoint: updateUserWheel?.raw[0]?.total_point,
    };
  }

  async wheelRand(user) {
    const block = await this.ratelimiterMongo
      .consume(user.id)
      .then((resp) => ({ blocked: false, ...resp }))
      .catch((err) => ({ blocked: true, ...err }));

    let { blocked, _consumedPoints } = block;
    if (blocked) {
      if (_consumedPoints > 100) {
        await this.UserRepository.update({ id: user.id }, { status: 0 });
        await this.loginSessionRepository.delete({ userId: user.id });
      }
      throw new HttpException(
        { statusCode: 429, message: 'Too Many Request' },
        429,
      );
    }

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const now = moment().format('YYYY-MM-DD'); // contoh: 2025-08-28
    const startOfDay = moment(now).startOf('day').toDate(); // 2025-08-28 00:00:00
    const endOfDay = moment(now).endOf('day').toDate(); // 2025-08-28 23:59:59

    try {
      let { wheelPoint, isTest, master_id_games, spinWheelDaily } =
        await this.commonService.generalParameter();
      wheelPoint = +wheelPoint || 0;
      isTest = isTest === 'true' || false;

      if (wheelPoint <= 0) {
        throw new InternalServerErrorException(
          'Server Not Yet Ready',
          'ERROR!!!',
        );
      }

      const userData = await this.UserRepository.createQueryBuilder('user')
        .where('user.id = :userId', { userId: user.id })
        .select(['user.id', 'user.point', 'user.special_point', 'user.age'])
        .setQueryRunner(queryRunner)
        .getOne();

      const prizeWheel = await this.prizeRepository.find({
        where: { typeId: 4 },
        select: ['id'],
      });

      const prizeIds = prizeWheel.map((p) => p.id);

      const wheelPerDay = await this.winnerRepository
        .createQueryBuilder('winner')
        .where('winner.userId = :userId', { userId: user.id })
        .andWhere('winner.prizeId IN (:...prizeIds)', { prizeIds })
        .andWhere('winner.created_at BETWEEN :start AND :end', {
          start: startOfDay,
          end: endOfDay,
        })
        .getCount();

      const chanceLeft = +spinWheelDaily - wheelPerDay;
      if (!userData) {
        throw new BadRequestException('User tidak ditemukan');
      }

      // if (wheelPerDay >= 3) {
      //   throw new BadRequestException({
      //     statusCode: 400,
      //     message: 'failed',
      //     data: {
      //       id: null,
      //       picture: '',
      //       name: null,
      //       title: 'Kesempatan Spin Hari Ini telah Habis.',
      //       desc: 'Kamu sudah menggunakan 3 kesempatan spin hari ini. Coba lagi besok untuk kesempatan menang lebih banyak hadiah menarik!',
      //       isTopup: null,
      //       getPoint: null,
      //       message: 'failed',
      //     },
      //   });
      // }
      if (chanceLeft <= 0) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'failed',
          data: {
            id: null,
            picture: '',
            name: null,
            title: 'Kesempatan Spin Hari Ini telah Habis.',
            desc: 'Kamu sudah menggunakan 3 kesempatan spin hari ini. Coba lagi besok untuk kesempatan menang lebih banyak hadiah menarik!',
            isTopup: null,
            getPoint: null,
            chanceLeft: 0,
            message: 'failed',
          },
        });
      }

      let userPoint = +userData.point || 0;
      let userSpecial = +userData.special_point || 0;
      const totalPoint = userPoint + userSpecial;

      // 🔹 Cek cukup saldo untuk spin
      if (totalPoint < wheelPoint) {
        throw new BadRequestException(
          'Point anda kurang untuk mengikuti game ini',
        );
      }

      // 🔹 Hitung penggunaan point & special point
      let usePoint = 0;
      let useSpecial = 0;

      if (userPoint >= wheelPoint) {
        usePoint = wheelPoint;
        useSpecial = 0;
      } else {
        usePoint = userPoint;
        useSpecial = wheelPoint - userPoint;
      }

      // 🔹 Update balance user
      const updated = await this.UserRepository.createQueryBuilder()
        .update()
        .set({
          point: () => `point - ${usePoint}`,
          special_point: () => `special_point - ${useSpecial}`,
        })
        .where('id = :userId', { userId: user.id })
        .andWhere('(point >= :minPoint OR special_point >= :minSpecial)', {
          minPoint: usePoint,
          minSpecial: useSpecial,
        })
        .setQueryRunner(queryRunner)
        .returning(['id', 'point', 'special_point'])
        .execute();

      if (updated.affected < 1) {
        throw new BadRequestException(
          'Point anda kurang untuk mengikuti game ini',
        );
      }

      // 🔹 Jalankan wheel randomizer
      let { id: winnerId, prize } = await this._randWheel(
        user.id,
        user.hp,
        queryRunner,
        +userData.age || 0,
      );

      // 🔹 Insert history: biaya spin
      const history = await this.historyRepository
        .createQueryBuilder()
        .insert()
        .values({
          coupon: '',
          entriesId: null,
          winnerId: null,
          point: -wheelPoint,
          type: 0,
          userId: userData.id,
          desc: 'Tukar Point Games',
          status: 1,
        })
        .returning(['id'])
        .setQueryRunner(queryRunner)
        .execute();

      // 🔹 Tambahkan reward (selalu ke special_point)
      if (+prize?.getPoint > 0) {
        await this.UserRepository.createQueryBuilder()
          .update()
          .set({ special_point: () => `special_point + ${prize.getPoint}` })
          .where('id = :userId', { userId: user.id })
          .setQueryRunner(queryRunner)
          .execute();
      }

      prize.desc = prize.desc.replace('{{1}}', prize.getPoint);

      // 🔹 Insert history: reward
      const historyGetPoint = await this.historyRepository
        .createQueryBuilder()
        .insert()
        .values({
          coupon: '',
          entriesId: null,
          winnerId,
          point: +prize?.getPoint || 0,
          type: 4,
          userId: userData.id,
          desc: 'Spinning Wheels Games',
          status: 1,
        })
        .returning(['id'])
        .setQueryRunner(queryRunner)
        .execute();

      await this.transactionSpecialPointRepository
        .createQueryBuilder()
        .insert()
        .values({
          point: prize.getPoint,
          userSpecialId: master_id_games,
          userId: user.id,
          createdById: user.id,
          historyId: historyGetPoint.generatedMaps[0].id,
        })
        .setQueryRunner(queryRunner)
        .execute();

      await queryRunner.commitTransaction();
      return { ...prize };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error.response, error.status);
    } finally {
      await queryRunner.release();
    }
  }

  async wordingShare(user, param: WordingShareDTO) {
    let { point, isMobile } = param;
    const { urlShareInternal } = await this.commonService.generalParameter();
    point = +point || 0;
    isMobile = isMobile || 1;
    const result = {
      title: `Share Successful!`,
      desc: `Aku baru saja mendapatkan ${point} Poin dari Hexos Spin! 

      Beli permen Hexos, temukan kode unik 8 digit di dalam kemasan, lalu tukarkan menjadi poin. Setelah itu, langsung mainkan Hexos Spin untuk kesempatan meraih ekstra poin!
Semakin banyak beli Hexos, semakin banyak poin yang bisa dikumpulkan dan ditukar dengan berbagai macam hadiah menarik.

Klik https://permenhexos.com/ lalu tukarkan kode unikmu dan main Hexos Spin!

Link tersebut merupakan website resmi Hexos untuk program Hexos Point Reward!

Hati-hati Penipuan!
 `,
      url_share: `https://permenhexos.com`,
    };

    const data = {
      wording: result.desc,
    };

    if (isMobile != 1) {
      await axios.post(`${urlShareInternal}`, data);
    }

    return result;
  }

  async cancelShare(user) {
    return {
      id: null,
      picture: '',
      name: null,
      title: 'Misi Tidak Selesai',
      desc: 'Kamu tidak mendapatkan poin Ekstra. Kamu harus membagikan ke social media agar mendapatkan poin setiap hari dan menangkan hadiahnya!',
      isTopup: null,
      getPoint: null,
      chanceLeft: 0,
    };
  }

  async dailyCheckin(user) {
    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // const periode = await this._checkPeriode();
      // if (periode === 1) {
      //   throw new BadRequestException('Periode Promo Belum Dimulai');
      // }
      // if (periode === 2) {
      //   throw new BadRequestException('Periode Promo Sudah Berakhir');
      // }
      const masterSpecialPoint = await this.commonService.masterSpecialPoint();

      let { dailyCheckIn } = masterSpecialPoint;
      let { startDailyCheckIn } = await this.commonService.generalParameter();
      startDailyCheckIn =
        startDailyCheckIn.toLowerCase() === 'true' ? true : false;
      if (!user) {
        throw new BadRequestException('User Tidak terdaftar!');
      }
      if (!startDailyCheckIn) {
        throw new BadRequestException(
          'Fitur Ini belum Bisa Digunakan untuk Saat ini',
        );
      }
      const currentIsoWeek = moment().isoWeekday();
      const checkCheckIn = await this.masterCheckInRepository
        .createQueryBuilder('masterCheckin')
        .leftJoinAndMapOne(
          'masterCheckin.dailiesCheckIn',
          DailyCheckIn,
          'dailiesCheckIn',
          `masterCheckin.id = dailiesCheckIn.masterCheckinId AND dailiesCheckIn.userId = ${user.id} AND to_char(dailiesCheckIn.checkInDate,'IW') = to_char(CURRENT_DATE,'IW')`,
        )
        .where(
          'masterCheckin.iso_week <= :currentIsoWeek AND dailiesCheckIn.id IS NULL',
          { currentIsoWeek },
        )
        .select([
          'masterCheckin.point',
          'masterCheckin.id',
          'dailiesCheckIn.id',
        ])
        .orderBy('masterCheckin.iso_week', 'ASC')
        .limit(1)
        .getMany()
        .then((v) => v?.[0] || null);
      const todayCheckIn = await this.dailyCheckInRepository
        .createQueryBuilder('dailyCheckIn')
        .where(
          'DATE(dailyCheckIn.checkInDate) = CURRENT_DATE AND dailyCheckIn.userId = :userId',
          { userId: user.id },
        )
        .select(['dailyCheckIn.id'])
        .getOne();

      if (todayCheckIn) {
        throw new BadRequestException(
          `Kamu sudah melakukan check in hari ini!`,
        );
      }

      if (!checkCheckIn?.dailiesCheckIn && checkCheckIn && !todayCheckIn) {
        const point = checkCheckIn.point;

        const updatedPoint = await this.UserRepository.createQueryBuilder()
          .update()
          .set({ special_point: () => `special_point + ${point}` })
          .where('id = :userId', { userId: user.id })
          .setQueryRunner(queryRunner)
          .execute();

        if (updatedPoint?.affected < 1) {
          throw new BadRequestException('Failed');
        }
        const dailyCheckIns = await this.dailyCheckInRepository
          .createQueryBuilder('dailyCheckin')
          .insert()
          .values({
            checkInDate: () => 'CURRENT_DATE',
            userId: user.id,
            masterCheckinId: checkCheckIn.id,
            status: 1,
          })
          .returning(['id'])
          .setQueryRunner(queryRunner)
          .execute();

        const history = await this.historyRepository
          .createQueryBuilder('history')
          .insert()
          .values({
            coupon: '',
            entriesId: null,
            winnerId: null,
            point,
            type: 6,
            userId: user.id,
            desc: `Daily Check In`,
            status: 1,
          })
          .setQueryRunner(queryRunner)
          .execute();

        await this.transactionSpecialPointRepository
          .createQueryBuilder()
          .insert()
          .values({
            userId: user.id,
            point: point,
            createdById: user.id,
            userSpecialId: dailyCheckIn.id,
            historyId: history.generatedMaps[0].id,
            dailyCheckInId: dailyCheckIns.generatedMaps[0].id,
          })
          .setQueryRunner(queryRunner)
          .execute();

        await this.tryCompleteMission(user, 'CHECK_IN');

        await queryRunner.commitTransaction();
        return {
          title: `Kamu berhasil Check-In dan mendapatkan ${point} Poin`,
          content: `Check-In setiap hari dan dapatkan lebih banyak poin!`,
        };
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error?.response, error?.status);
    } finally {
      await queryRunner.release();
    }
  }

  async tryCompleteMission(
    user,
    missionType: string,
    param?: CompleteMissionDTO,
  ) {
    const today = moment().tz('Asia/Jakarta').format('YYYY-MM-DD');

    const { dailyMission } = await this.commonService.masterSpecialPoint();

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const mission = await this.masterDailyMissionRepository.findOne({
      where: {
        day_number: +moment(today).format('DD'),
        mission_type: missionType,
      },
    });

    // const userMission = await this.dailyMissionRepository.findOne({
    if (!mission) return;

    const userMission = await this.dailyMissionRepository.findOne({
      where: {
        userId: user.id,
        month: moment(today).format('MM'),
        year: moment(today).format('YYYY'),
        masterDailyMissionId: mission.id,
      },
    });

    if (!userMission) {
      console.log('User mission tidak ditemukan');
      return; // atau throw error tergantung logic lo
    }

    if (userMission.status === 2) {
      return `Anda sudah menyelesaikan misi untuk hari ini!`;
    }

    try {
      const updatedPoint = await this.UserRepository.createQueryBuilder('users')
        .update()
        .set({
          special_point: () => `special_point + ${mission.reward_points}`,
        })
        .where('id = :userId', { userId: user.id })
        .setQueryRunner(queryRunner)
        .execute();

      if (updatedPoint?.affected < 1) {
        throw new BadRequestException('Failed');
      }

      const dailyMissions = await this.dailyMissionRepository
        .createQueryBuilder('dailyMission')
        .update()
        .set({
          updated_at: () => 'CURRENT_TIMESTAMP',
          status: 2,
        })
        .where('id = :id', { id: userMission.id })
        .returning(['id'])
        .setQueryRunner(queryRunner)
        .execute();

      const history = await this.historyRepository
        .createQueryBuilder('history')
        .insert()
        .values({
          coupon: param.coupon || '',
          entriesId: null,
          winnerId: null,
          point: mission.reward_points,
          type: 7,
          userId: user.id,
          desc: `Daily Mission`,
          status: 1,
        })
        .setQueryRunner(queryRunner)
        .execute();

      await this.transactionSpecialPointRepository
        .createQueryBuilder()
        .insert()
        .values({
          userId: user.id,
          point: mission.reward_points,
          createdById: user.id,
          userSpecialId: dailyMission.id,
          historyId: history.generatedMaps[0].id,
          dailyMissionId: dailyMissions.raw[0].id,
        })
        .setQueryRunner(queryRunner)
        .execute();

      await queryRunner.commitTransaction();

      return {
        title: 'Selamat!',
        content: `Kamu berhasil mendapatkan ${mission.reward_points} poin dari Misi Harian. \n\n Tunggu kejutan-kejutan dari Hexos untuk menukar poin dengan hadiah-hadiah menarik!`,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error.response, error.status);
    } finally {
      await queryRunner.release();
    }
  }

  async insertMission(user) {
    const today = moment().tz('Asia/Jakarta').format('YYYY-MM-DD');

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const mission = await this.masterDailyMissionRepository.findOne({
      where: {
        day_number: +moment(today).format('DD'),
        status: 1,
      },
    });

    // const userMission = await this.dailyMissionRepository.findOne({
    if (!mission)
      return {
        statusCode: 400,
        message: 'Misi untuk hari ini tidak tersedia',
        data: {
          message: 'Misi untuk hari ini tidak tersedia',
        },
      };

    const userMission = await this.dailyMissionRepository.findOne({
      where: {
        userId: user.id,
        month: moment(today).format('MM'),
        year: moment(today).format('YYYY'),
        masterDailyMissionId: mission.id,
      },
    });

    //   where: { userId: userId, checkInDate: today },
    // });
    if (userMission)
      return {
        statusCode: 400,
        message: 'Misi hari ini sudah ada!',
        data: {
          message: 'Data Misi hari ini sudah ada!',
        },
      };

    try {
      const dailyMissions = await this.dailyMissionRepository
        .createQueryBuilder('daily_mission')
        .insert()
        .values({
          checkInDate: () => 'CURRENT_DATE',
          userId: user.id,
          masterDailyMissionId: mission.id,
          status: 0,
          month: moment(today).format('MM'),
          year: moment(today).format('YYYY'),
        })
        .returning(['id'])
        .setQueryRunner(queryRunner)
        .execute();

      await queryRunner.commitTransaction();

      return { statusCode: 200, message: 'Berhasil insert daily mission' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error.response, error.status);
    } finally {
      await queryRunner.release();
    }
  }

  async finishMission(user, missionType: string) {
    const today = new Date().toISOString().split('T')[0];

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const { dailyMission } = await this.commonService.masterSpecialPoint();

    const mission = await this.masterDailyMissionRepository.findOne({
      where: {
        day_number: +moment(today).format('DD'),
        mission_type: missionType,
      },
    });

    if (!mission) return;

    const userMission = await this.dailyMissionRepository.findOne({
      where: {
        userId: user.id,
        month: moment(today).format('MM'),
        year: moment(today).format('YYYY'),
        masterDailyMissionId: mission.id,
      },
    });

    //   where: { userId: userId, checkInDate: today },
    // });
    if (userMission.status === 1) {
      throw new BadRequestException(
        `Anda sudah melakukan misi untuk hari ini!`,
      );
    }

    try {
      const dailyMissions = await this.dailyMissionRepository
        .createQueryBuilder('dailyMission')
        .update()
        .set({
          updated_at: () => 'CURRENT_TIMESTAMP',
          status: 1,
        })
        .where('id = :id', { id: userMission.id })
        .setQueryRunner(queryRunner)
        .execute();

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (!error?.response || !error?.status) {
        throw new InternalServerErrorException('Internal Server Error');
      }
      throw new HttpException(error.response, error.status);
    } finally {
      await queryRunner.release();
    }
  }

  async cutoffPoint(): Promise<number> {
    const result = await this.UserRepository.createQueryBuilder()
      .update(Users)
      .set({
        cutoff_point: () => `"point"`,
        cutoff_special_point: () => `"special_point"`,
      })
      .where(`status = :status`, { status: 1 })
      .execute();

    return result.affected ?? 0;
  }

  async topupWinner(param: TopupWinnerDTO, user) {
    const { apiTopup, brandId, isTopup, hadiahLangsungContent, scriptSubmit } =
      await this.commonService.generalParameter();

    let resCorrect = await this._scriptText(scriptSubmit, 'correctPrizeValid');

    const winner = await this.winnerRepository.findOne({
      where: { userId: user.id, status: 1, type: Not(3) },
    });

    const history = await this.historyRepository.findOne({
      where: { userId: user.id, status: 0 },
    });

    const prize = await this.prizeSubmitRepository.findOne({
      where: { uuid: param.uuid },
    });

    if (!winner) {
      throw new BadRequestException(`Winner Not Found`);
    }

    if (!history) {
      throw new BadRequestException(`History Not Found`);
    }

    if (!prize) {
      throw new BadRequestException(`Prize Not Found`);
    }

    //update winner
    const updateWinner = await this.winnerRepository.update(
      {
        id: winner.id,
        status: 1,
      },
      {
        prizeId: prize.prizeId,
        type: prize.topupType,
        amount: prize.amount,
        prizeSubmitId: prize.id,
        userId: user.id,
        prizeDetailId: null,
        account_number: user.hp,
        total: 1,
        masterBrandId: '66b71d06-d996-4cf0-83d1-522de2c6a3a9',
        code_topup: prize.codes,
        is_approved: 0,
        is_mystery_box: 0,
      },
    );

    const body = {
      winnerId: winner.id,
      brandId: brandId,
      userId: +isTopup,
      isTopup: 1,
    };

    resCorrect.title = resCorrect.title
      .replace('{{1}}', `${user.name}`)
      .replace('{{2}}', `${prize.name_sub}`)
      .replace('{{3}}', `${prize.name_sub}`)
      .replace('{{4}}', Number(prize.amount).toLocaleString('id-ID'));

    if (updateWinner.affected > 0) {
      try {
        await this.historyRepository.update(
          {
            winnerId: winner.id,
            userId: user.id,
          },
          {
            status: 1,
            desc: () => `CONCAT('E-wallet ${prize.name} + ', point, ' Poin')`,
          },
        );
        const topup = await axios.post(`${apiTopup}`, body);

        await this.notificationRepository.insert({
          userId: user.id,
          title: `Hadiah Langsung - ${prize.name}`,
          content: `${resCorrect.title}\n\n${resCorrect.messageBody}\n\n${resCorrect.footer}`,
          data: '',
          status: 0,
        });

        return {
          statusCode: 201,
          message: `${resCorrect.messageBody}`,
          data: {
            title: `${resCorrect.title}`,
            message: `${resCorrect.messageBody}`,
            footer: `${resCorrect.footer}`,
          },
        };

        // Hanya log data yang penting
      } catch (error) {
        if (error.response) {
          console.error('Response Error:', error.response.data);
          console.error('Status:', error.response.status);
        }
      }
    }
  }

  async topupPrize(id: number, user) {
    const winnerExist = await this.winnerRepository.findOne({
      where: { id },
    });

    if (!winnerExist) {
      throw new BadRequestException(`Winner Not Found`);
    }

    const prizeList = await this.prizeSubmitRepository.find({
      where: {
        prizeSubmitCategoryId: winnerExist.prizeSubmitCategoryId,
        status: 1,
      },
      select: ['id', 'uuid', 'name', 'name_sub'],
    });

    return prizeList;
  }
}
