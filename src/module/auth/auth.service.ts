import { BadRequestException, Injectable } from '@nestjs/common';
import { AppConfigService } from '@common/config/api/config.service';
import { CommonService } from '@common/services/common.service';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { UserRepository } from 'src/models/user/user.repository';
import { LoginSessionRepository } from 'src/models/login_session/login_session.repository';
import { DistrictRepository } from 'src/models/district/district.repository';
import { Users } from 'src/models/user/user.entity';
import * as moment from 'moment';
import {
  TokenPayloadDto,
  LoginDto,
  DevicesDto,
  ChangePassDTO,
  RegisterDTO,
  forgotPasswordDto,
  AddKtpDTO,
} from 'src/dto/auth.dto';
import axios from 'axios';
import { LessThanOrEqual, MoreThan, Not } from 'typeorm';
import { NodemailerService } from '../nodemailer/nodemailer.service';
import { OtpRepository } from 'src/models/otp/otp.repository';
import { ScriptConfigService } from '@common/config/script/config.service';
import { MainDbConfigService } from '@common/config/db/config.service';
import { Entries } from 'src/models/entries/entries.entity';
import { ScriptRepository } from 'src/models/script/script.repository';
import { GeneralParameterRepository } from 'src/models/general_parameter/general_parameter.repository';
import { NotificationRepository } from 'src/models/notification/notification.repository';
import { UserRankRepository } from 'src/models/user_rank/user-rank.repository';
import { UserRankPeriodeRepository } from 'src/models/user_rank_periode/user-rank_periode.repository';
import { TSpecialPointRepository } from 'src/models/t_special_point/t_special_point.repository';
import { User } from '@common/decorators/param.user.decorator';
import { HistoryRepository } from 'src/models/history/history.repository';
import { UserService } from '../user/user.service';
@Injectable()
export class AuthService {
  constructor(
    private readonly commonService: CommonService,
    private readonly jwtService: JwtService,
    private readonly appConfigService: AppConfigService,
    private nodemailerService: NodemailerService,
    private userService: UserService,
    private readonly mainDbConfigService: MainDbConfigService,

    private scriptService: ScriptConfigService,
  ) {}

  @InjectRepository(UserRepository)
  private UserRepository: UserRepository;

  @InjectRepository(LoginSessionRepository)
  private loginSessionRepository: LoginSessionRepository;

  @InjectRepository(DistrictRepository)
  private districtRepository: DistrictRepository;

  @InjectRepository(OtpRepository)
  private otpRepository: OtpRepository;

  @InjectRepository(ScriptRepository)
  private scriptRepository: ScriptRepository;

  @InjectRepository(NotificationRepository)
  private notificationRepository: NotificationRepository;

  @InjectRepository(UserRankRepository)
  private userRankRepository: UserRankRepository;

  @InjectRepository(TSpecialPointRepository)
  private transactionSpecialPoint: TSpecialPointRepository;

  @InjectRepository(HistoryRepository)
  private historyRepository: HistoryRepository;

  private async _getCookie(user: Users): Promise<string> {
    const { COOKIES_EXPIRATION_DAY } =
      await this.commonService.generalParameter();
    const expiredDate = moment()
      .add(+COOKIES_EXPIRATION_DAY || 1, 'day')
      .unix()
      .toString();
    const curentDate = moment().unix().toString();
    const subDate = moment().subtract(7, 'day').unix().toString();
    let loginSession = await this.loginSessionRepository
      .createQueryBuilder('loginSession')
      .where(
        'loginSession.user.id = :userId AND loginSession.expired >= :curentDate',
        { curentDate, userId: user.id },
      )
      .innerJoin('loginSession.user', 'users')
      .getOne();
    if (loginSession) {
      await this.loginSessionRepository.update(
        { id: loginSession.id },
        { expired: subDate },
      );
    }

    loginSession = await this.loginSessionRepository.save({
      expired: expiredDate,
      mediaId: user.mediaId,
      user,
    });
    const strPayload = JSON.stringify({ session: loginSession.sessionId });
    const hashPayload = await this.commonService.cryptoEncrypt(strPayload);
    const payload: TokenPayloadDto = { token: hashPayload };
    const token = this.jwtService.sign(payload, {
      secret: this.appConfigService.CRYPTO_SECRET,
    });
    return token;
  }

  private async _scriptText(type: number, name: string) {
    return this.scriptRepository.findOne({
      where: { status: 1, type, name },
    });
  }

  async profile(user) {
    const users = await this.UserRepository.findOne({
      where: { id: user.id },
      select: ['fullname', 'hp', 'regency', 'birthdate', 'picture'],
    });
    return users;
  }
  async generateOtp(hp, user) {
    let { otpExpired } = await this.commonService.generalParameter();
    otpExpired = +otpExpired || 0;
    let otp = '';
    let uniqueOtp = true;
    await this.otpRepository.update({ hp, status: 0 }, { status: 1 });
    const expiredTime = moment().add(otpExpired, 'minute').unix();
    while (uniqueOtp) {
      otp = await this.commonService.randString(4, '1234567890', '');
      uniqueOtp = (await this.otpRepository.findOne({
        where: { otpCode: otp },
        select: ['id'],
      }))
        ? true
        : false;
    }
    const createOtp = await this.otpRepository.save({
      otpCode: otp,
      hp,
      expired: expiredTime,
      userId: user?.id || null,
    });
    return { otp, otpExpired, otpId: createOtp.id };
  }

  async validasiOTP(otp: string) {
    let script = await this.scriptService;
    const { scriptForgot } = await this.commonService.generalParameter();
    //success
    const resForgotSuccess = await this._scriptText(scriptForgot, 'success');
    //invalidOtp
    const resForgotInvalidOtp = await this._scriptText(
      scriptForgot,
      'invalidOtp',
    );
    const currentime = moment().unix();
    let user: Users = null;
    const validasiOtp = await this.otpRepository.findOne({
      where: { otpCode: otp, status: 0, expired: MoreThan(currentime) },
      select: ['id', 'userId'],
    });
    if (validasiOtp) {
      await this.otpRepository.update(
        { id: validasiOtp.id },
        { status: 1, read_at: moment().format('YYYY-MM-DD HH:mm:ss') },
      );
      if (validasiOtp.userId) {
        user = await this.UserRepository.findOne({
          where: { id: validasiOtp.userId },
        });
      }
      if (user && user.status === 0) {
        await this.UserRepository.update({ id: user.id }, { status: 1 });
      }
      await this.notificationRepository.save({
        userId: user.id,
        title: 'Lupa Kata Sandi',
        prizeId: null,
        content: `${resForgotSuccess.title}\n\n${resForgotSuccess.messageBody}`,
        data: '',
      });
    }
    return {
      result: validasiOtp ? true : false,
      title: validasiOtp
        ? `${resForgotSuccess.title}`
        : `${resForgotInvalidOtp.title}`,
      message: `${
        validasiOtp
          ? `${resForgotSuccess.messageBody}`
          : `${resForgotInvalidOtp.messageBody}`
      }`,
    };
  }

  async forgotPassword(param: forgotPasswordDto, user) {
    let script = await this.scriptService;
    let users: Users = null;
    users = await this.UserRepository.findOne({
      where: { id: user.id },
      select: ['email'],
    });
    let { newPassword, reNewPassword } = param;
    const { scriptForgot } = await this.commonService.generalParameter();
    //invalidPassword
    const resPassword = await this._scriptText(scriptForgot, 'invalidPassword');
    //invalidReType
    const resReType = await this._scriptText(scriptForgot, 'invalidReType');
    //success
    const resSuccess = await this._scriptText(scriptForgot, 'success');
    if (newPassword.length < 8) {
      return this.commonService.invalidScript(resPassword);
    }
    if (reNewPassword !== newPassword) {
      return this.commonService.invalidScript(resReType);
    }
    reNewPassword = await this.commonService.bcriptSign(reNewPassword);
    await this.UserRepository.update(
      { id: user.id },
      { password: reNewPassword },
    );
    return this.commonService.validScript(resSuccess);
  }

  async validasiEmail(email: string) {
    let hp = '';
    let token = '';
    const { scriptForgot } = await this.commonService.generalParameter();
    //invalidEmail
    const resInvalidEmail = await this._scriptText(
      scriptForgot,
      'invalidEmail',
    );
    email = email.toLowerCase();
    let user: Users = null;
    user = await this.UserRepository.findOne({
      where: { email },
    });
    if (!user) {
      return this.commonService.invalidScript(resInvalidEmail);
    }
    hp = user.hp;
    token = user ? await this._getCookie(user) : null;

    await this.sendOtp(email, '1');

    return {
      message: 'Email anda valid',
      token,
      result: token ? true : false,
    };
  }

  async sendOtp(email: string, register: string) {
    const isRegistered = +register || 0;
    let hp = '';
    let token = '';
    let script = await this.scriptService;
    const { scriptForgot } = await this.commonService.generalParameter();
    //invalidEmail

    let user: Users = null;
    if (isRegistered === 1) {
      user = await this.UserRepository.findOne({
        where: { email },
      });

      hp = user.hp;
    }
    const { otp, otpExpired, otpId } = await this.generateOtp(hp, user);

    if (email !== '') {
      await this.nodemailerService.sendEmail({
        email,

        subject: 'OTP Hexos',
        text: `Silahkan masukan kode OTP ini untuk melanjutkan proses Lupa Password.
                
                ${otp}
                Kode ini berlaku selama ${otpExpired} menit
                
                Terima kasih.`,
      });
    }
    return {
      message: 'Silahkan lihat email anda',
    };
  }

  async logout(sessionId: string) {
    const subDate = moment().subtract(7, 'day').unix().toString();
    await this.loginSessionRepository.update(
      { sessionId },
      { expired: subDate },
    );
  }

  async changePassword(param: ChangePassDTO, user) {
    let { password, retype } = param;

    const { scriptForgot } = await this.commonService.generalParameter();
    //invalidPassword
    const resPassword = await this._scriptText(scriptForgot, 'invalidPassword');
    //invalidReType
    const resReType = await this._scriptText(scriptForgot, 'invalidReType');
    //success
    const resSuccess = await this._scriptText(scriptForgot, 'success');
    if (password.length < 8) {
      return this.commonService.invalidScript(resPassword);
    }
    if (retype !== password) {
      return this.commonService.invalidScript(resReType);
    }

    password = await this.commonService.bcriptSign(password);

    await this.UserRepository.update({ id: user.id }, { password });
    // await this.notificationRepository.save({
    //   userId: user.id,
    //   title: 'Ubah Kata Sandi',
    //   prizeId: null,
    //   content: `${resSuccess.title}`,
    //   data: '',
    // });

    return this.commonService.validScript(resSuccess);
  }

  async validasiPassword(user, password: string) {
    const users = await this.UserRepository.findOne({ where: { id: user.id } });
    const passwordHash = users.password;
    const decryptedPass = await this.commonService.cryptoDecrypt(passwordHash);
    if (password === decryptedPass) {
      return true;
    }
    throw new BadRequestException('Passoword not valid');
  }

  async login(param: LoginDto) {
    let { password, hp } = param;
    hp = hp.toLowerCase();
    let newHp = '';
    const { scriptLogin } = await this.commonService.generalParameter();
    //success
    const resSuccess = await this._scriptText(scriptLogin, 'success');
    //unregister
    const resUnregister = await this._scriptText(scriptLogin, 'unregister');
    //wrongPass
    const resWrongPass = await this._scriptText(scriptLogin, 'wrongPass');
    newHp = this.commonService.changePhone(hp, '62') || '';

    const user = await this.UserRepository.createQueryBuilder('user')
      .where('user.email = :email', { email: hp })
      .orWhere('user.hp = :hp', { hp: newHp })
      .andWhere('user.status = :status', { status: 1 })
      .getOne();

    if (!user) {
      return this.commonService.invalidScript(resUnregister);
    }

    const comparePass = await this.commonService.bcriptCompare(
      password,
      user.password,
    );

    if (!comparePass) {
      return this.commonService.invalidScript(resWrongPass);
    }

    const token = await this._getCookie(user);

    return {
      data: {
        token: token,
        messageBody: `${resSuccess.messageBody}`,
        title: `${resSuccess.title}`,
        footer: `${resSuccess.footer}`,
      },
    };
  }

  async register(param: RegisterDTO) {
    let { hp, email, name, city, tnc, password, ktp, is_policy } = param;
    hp = this.commonService.changePhone(hp, '62');
    email = email.toLowerCase();
    const now = moment().format('MM-DD');

    const generalParameter = await this.commonService.generalParameter();
    const {
      minimumAge,
      scriptRegister,
      scriptKtp,
      yearNow,
      specialWelcomeLimit,
      specialWelcomeDate,
      specialWelcomePoint,
    } = generalParameter;

    const masterSpecialPoint = await this.commonService.masterSpecialPoint();
    let { registrasiSpecialIndependence, userBirthday } = masterSpecialPoint;

    //alredyPhoneKtpEmail
    const userRegistered = await this._scriptText(
      scriptRegister,
      'userRegistered',
    );

    const today = moment(); // keep as moment object

    const rcvdTime = moment().format('YYYY-MM-DD HH:mm:ss');

    //invalidAge
    const invalidAge = await this._scriptText(scriptRegister, 'invalidAge');

    //invalidPasswordLength
    const passwordInvalid = await this._scriptText(scriptRegister, 'minPass');
    //success
    const resSuccess = await this._scriptText(scriptRegister, 'success');
    //invalid Ktp
    const invalidKtp = await this._scriptText(scriptKtp, 'invalidKtp');
    //ktp register
    const ktpRegistered = await this._scriptText(scriptKtp, 'ktpRegistered');

    const validasiKtp = await this._validasiKtp(ktp);

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const hpDuplicate = await this.UserRepository.findOne({
      where: { hp: hp },
    });

    const emailDuplicate = await this.UserRepository.findOne({
      where: { email },
    });

    const ktpDuplicate = await this.UserRepository.findOne({
      where: { identity: ktp },
    });

    if ((hpDuplicate && hp) || (emailDuplicate && email)) {
      return this.commonService.invalidScript(userRegistered);
    }

    if (validasiKtp.isValid == 0) {
      return this.commonService.invalidScript(invalidKtp);
    }

    if (+validasiKtp.age < +minimumAge) {
      return this.commonService.invalidScript(invalidAge);
    }

    if (password.length < 8) {
      return this.commonService.invalidScript(passwordInvalid);
    }

    if (ktpDuplicate && ktp) {
      return this.commonService.invalidScript(ktpRegistered);
    }

    password = await this.commonService.bcriptSign(password);
    let registrasiValue = 0;

    const savedUser = await this.UserRepository.save({
      status: 1,
      mediaId: 4,
      fullname: name,
      birthdate: validasiKtp.birthDate || null,
      birthplace: validasiKtp.area.city.name || city,
      age: validasiKtp.age,
      identity: ktp,
      hp: hp,
      is_agree: tnc == true ? 1 : 0,
      is_policy: is_policy == true ? 1 : 0,
      regency: city,
      password: password,
      email: email,
    });

    if (now == moment(validasiKtp.birthDate).format('MM-DD')) {
      userBirthday.script = userBirthday.script
        .replace('{{1}}', `${savedUser.fullname}`)
        .replace('{{2}}', `${userBirthday.value}`);

      const history = await this.historyRepository.insert({
        point: userBirthday.value,
        userId: savedUser.id,
        type: 8,
        desc: 'User Birthday',
      });

      await this.transactionSpecialPoint.save({
        userId: savedUser.id,
        point: userBirthday.value,
        historyId: history.generatedMaps[0].id,
        createdById: savedUser.id,
        userSpecialId: userBirthday.id,
      });

      await this.UserRepository.createQueryBuilder('user')
        .update()
        .setQueryRunner(queryRunner)
        .where(`id = :userId`, { userId: savedUser.id })
        .set({
          special_point: () => `special_point+${userBirthday.value}`,
        })
        .returning(['id', 'special_point'])
        .execute();

      await this.notificationRepository.save({
        userId: savedUser.id, // Use the id from the saved user
        title: 'Ulang Tahun',
        prizeId: null,
        content: `${userBirthday.script}`,
        data: '',
      });
    }

    if (
      registrasiSpecialIndependence.startDate <= rcvdTime &&
      registrasiSpecialIndependence.endDate >= rcvdTime
    ) {
      const allowedMonths: string[] = JSON.parse(specialWelcomeDate); // contoh: ['2025-11']

      // Ambil bulan user terdaftar (format YYYY-MM)
      const userMonth = moment(savedUser.created_at)
        .tz('Asia/Jakarta')
        .format('YYYY-MM');

      // Cek apakah bulan user terdaftar masuk ke daftar special
      if (allowedMonths.includes(userMonth)) {
        // Hitung berapa user di bulan tersebut
        const userCount = await this.UserRepository.createQueryBuilder('user')
          .where(
            `TO_CHAR(user.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = :month`,
            {
              month: userMonth,
            },
          )
          .getCount();

        if (userCount <= specialWelcomeLimit) {
          registrasiValue = registrasiSpecialIndependence.value;
        }

        // Contoh: bisa lanjut tambahin logic reward
        // if (userCount <= 1000) { ... }
      }
      //replace value

      if (registrasiValue == registrasiSpecialIndependence.value) {
        registrasiSpecialIndependence.script =
          registrasiSpecialIndependence.script.replace(
            '{{1}}',
            `${registrasiSpecialIndependence.value}`,
          );

        const history2 = await this.historyRepository.insert({
          userId: savedUser.id,
          type: 9,
          point: registrasiSpecialIndependence.value,
          desc: `Registrasi Welcome Point`,
        });
        //insert to transaction special point
        await this.transactionSpecialPoint.save({
          userId: savedUser.id,
          point: registrasiSpecialIndependence.value,
          historyId: history2.generatedMaps[0].id,
          createdById: savedUser.id,
          userSpecialId: registrasiSpecialIndependence.id,
        });

        //update point user special point
        await this.UserRepository.createQueryBuilder('user')
          .update()
          .setQueryRunner(queryRunner)
          .where(`id = :userId`, { userId: savedUser.id })
          .set({
            special_point: () =>
              `special_point+${registrasiSpecialIndependence.value}`,
          })
          .returning(['id', 'special_point'])
          .execute();

        await this.notificationRepository.save({
          userId: savedUser.id, // Use the id from the saved user
          title: 'Registrasi',
          prizeId: null,
          content: `${registrasiSpecialIndependence.script}`,
          data: '',
        });
      } else {
        await this.notificationRepository
          .createQueryBuilder('notification')
          .insert()
          .setQueryRunner(queryRunner)
          .values({
            userId: savedUser.id, // Use the id from the saved user
            title: 'Registrasi',
            prizeId: null,
            content: `${resSuccess.title}\n\n${resSuccess.messageBody}`,
            data: '',
          })
          .execute();
      }
    } else {
      await this.notificationRepository
        .createQueryBuilder('notification')
        .insert()
        .setQueryRunner(queryRunner)
        .values({
          userId: savedUser.id, // Use the id from the saved user
          title: 'Registrasi',
          prizeId: null,
          content: `${resSuccess.title}\n\n${resSuccess.messageBody}`,
          data: '',
        })
        .execute();
    }

    await queryRunner.commitTransaction();

    return this.commonService.validScript(resSuccess);
  }

  async addKtp(param: AddKtpDTO, user) {
    const { ktp } = param;

    const validasiKtp = await this._validasiKtp(ktp);

    const { scriptRegister, scriptKtp, minimumAge } =
      await this.commonService.generalParameter();

    //invalid Ktp
    const invalidKtp = await this._scriptText(scriptKtp, 'invalidKtp');
    //ktp register
    const ktpRegistered = await this._scriptText(scriptKtp, 'ktpRegistered');
    //invalidAge
    const invalidAge = await this._scriptText(scriptRegister, 'invalidAge');
    //ktp sukses
    const ktpSuccess = await this._scriptText(scriptKtp, 'addKtpSuccess');

    const dataSource = await this.mainDbConfigService.dbConnection();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const userExist = await this.UserRepository.findOne({
        where: { id: user.id },
      });

      if (!userExist) {
        throw new BadRequestException(`User tidak terdaftar`);
      }

      const ktpDuplicate = await this.UserRepository.findOne({
        where: { identity: ktp },
      });

      if (validasiKtp.isValid == 0) {
        return this.commonService.invalidScript(invalidKtp);
      }

      if (+validasiKtp.age < +minimumAge) {
        return this.commonService.invalidScript(invalidAge);
      }

      if (ktpDuplicate && ktp) {
        return this.commonService.invalidScript(ktpRegistered);
      }

      await this.UserRepository.update(
        { id: user.id },
        { identity: ktp, gender: validasiKtp.gender },
      );

      await queryRunner.commitTransaction();

      return this.commonService.validScript(ktpSuccess);
    } catch (error) {
      throw new error();
    }
  }

  async _validasiKtp(ktp) {
    ktp = +ktp || 0;
    ktp = ktp.toString();
    const codeProvince = ktp.substring(0, 2);
    const codeRegency = ktp.substring(0, 4);
    const codeDistrict = ktp.substring(0, 6);
    const bornDate =
      parseInt(ktp.substring(6, 8)) > 40
        ? parseInt(ktp.substring(6, 8)) - 40
        : ktp.substring(6, 8);
    const gender =
      ktp == ''
        ? ''
        : parseInt(ktp.substring(6, 8)) > 40
        ? 'F'
        : parseInt(ktp.substring(6, 8)) < 40
        ? 'M'
        : '';
    const yearNow = String(new Date().getFullYear()).substring(2, 4);
    const bornYear =
      parseInt(ktp.substring(10, 12)) > parseInt(yearNow) ? 19 : 20;
    let birthDate =
      ktp.length < 16 || parseInt(ktp.substring(8, 10)) > 12 || bornDate > 31
        ? '0000-00-00'
        : bornYear +
          ktp.substring(10, 12) +
          '-' +
          ktp.substring(8, 10) +
          '-' +
          bornDate;
    birthDate = moment(birthDate).isValid() ? birthDate : '0000-00-00';
    const ages = moment(birthDate).isValid()
      ? moment().diff(birthDate, 'years', false).toString()
      : 'Invalid date';
    const age =
      ages === 'Invalid date'
        ? '0'
        : ages.length > 2
        ? '0'
        : birthDate == null
        ? '0'
        : ages;

    const findArea = await this.districtRepository
      .createQueryBuilder('district')
      .where('district.code = :codeDistrict AND district.status = :status', {
        codeDistrict,
        status: 1,
      })
      .innerJoinAndSelect('district.city', 'city')
      .innerJoinAndSelect('city.province', 'province')
      .getOne();
    const area = {
      province: {
        name: findArea?.city?.province?.name || '',
        code: findArea?.city?.province?.code || '0',
      },
      city: {
        name: findArea?.city?.name || '',
        code: findArea?.city?.code || '0',
      },
      district: {
        name: findArea?.name || '',
        code: findArea?.code || '0',
      },
    };
    const isValid =
      area.province.name === '' ||
      area.city.name === '' ||
      area.district.name === '' ||
      age === '0' ||
      gender === '' ||
      birthDate === '0000-00-00' ||
      ktp.length > 16
        ? 0
        : 1;
    return {
      area,
      birthDate,
      codeDistrict,
      codeProvince,
      codeRegency,
      gender,
      isValid,
      age,
    };
  }
}
