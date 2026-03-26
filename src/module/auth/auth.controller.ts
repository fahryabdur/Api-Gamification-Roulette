import {
  Controller,
  UseInterceptors,
  Get,
  Post,
  Body,
  UseGuards,
  Res,
  Delete,
  Param,
  Query,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TransformInterceptor } from '@common/interceptors/transform.interceptor';
import { User } from '@common/decorators/param.user.decorator';
import { AuthService } from './auth.service';
import JwtAuthGuard from '@common/guards/JwtAuth.guards';
import {
  AddKtpDTO,
  ChangePassDTO,
  forgotPasswordDto,
  LoginDto,
  RegisterDTO,
  ValidasiPassDTO,
} from 'src/dto/auth.dto';
import { LoginPipe, RegisterPipe } from './auth.pipe';
import { response } from 'express';

@ApiSecurity('auth')
@ApiTags('Auth')
@UseInterceptors(TransformInterceptor)
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/login')
  async login(@Body(LoginPipe) params: LoginDto, @Res() response) {
    const res: any = await this.authService.login(params);
    if (res && res.data.token) {
      response.header({ Authentication: res.data.token });
      return response.send({
        statusCode: 200,
        message: 'Success',
        data: {
          title: res.data.title,
          messageBody: res.data.messageBody,
          footer: res.data.footer,
        },
      });
    } else {
      return await this.authService.login(params);
    }
  }

  @Post('/register')
  async register(@Body(RegisterPipe) params: RegisterDTO) {
    return await this.authService.register(params);
  }

  @Post('/addKtp')
  @UseGuards(JwtAuthGuard)
  async addKtp(@Body() param: AddKtpDTO, @User() user) {
    return this.authService.addKtp(param, user);
  }

  @Get('/validasiEmail/:email')
  async validasiEmail(@Param('email') email: string, @Res() response) {
    const validasiEmail: any = await this.authService.validasiEmail(email);

    if (validasiEmail && validasiEmail.token) {
      validasiEmail.token
        ? response.header({ Authentication: validasiEmail.token })
        : null;
      const statusCode = validasiEmail.result ? 201 : 400;

      return response.status(statusCode).send({
        statusCode,
        message:
          validasiEmail.message === '' ? 'success' : validasiEmail.message,
        data: {
          result: validasiEmail.result,
          message:
            validasiEmail.message === '' ? 'success' : validasiEmail.message,
        },
      });
    } else {
      return this.authService.validasiEmail(email);
    }
  }

  @Get('/send/otp/:email')
  async sendOTP(
    @Param('email') email: string,
    @Query('register') register: string,
  ) {
    return this.authService.sendOtp(email, register);
  }

  @Get('/validasiOtp/:otp')
  async validasiOTP(@Param('otp') otp: string, @Res() response) {
    const validasiOTP = await this.authService.validasiOTP(otp);

    const statusCode = validasiOTP.result ? 201 : 400;
    return response.status(statusCode).send({
      statusCode,
      message: validasiOTP.message === '' ? 'success' : validasiOTP.message,
      data: {
        type: validasiOTP.result ? 2 : 0,
        title: validasiOTP.title,
        result: validasiOTP.result,
        message: validasiOTP.message === '' ? 'success' : validasiOTP.message,
      },
    });
  }

  @Get('/profile')
  @UseGuards(JwtAuthGuard)
  async profile(@User() user) {
    return this.authService.profile(user);
  }

  @Post('/changePassword')
  @UseGuards(JwtAuthGuard)
  async changePassword(@Body() param: ChangePassDTO, @User() user) {
    return this.authService.changePassword(param, user);
  }

  @Post('/forgotPassword')
  @UseGuards(JwtAuthGuard)
  async forgotPassword(@Body() param: forgotPasswordDto, @User() user) {
    return this.authService.forgotPassword(param, user);
  }

  @Post('/password')
  @UseGuards(JwtAuthGuard)
  async checkPass(@Body() password: ValidasiPassDTO, @User() user) {
    return this.authService.validasiPassword(user, password.password);
  }

  @Get('/logout')
  @UseGuards(JwtAuthGuard)
  logout(@User() user) {
    return this.authService.logout(user.sessionId);
  }
}
