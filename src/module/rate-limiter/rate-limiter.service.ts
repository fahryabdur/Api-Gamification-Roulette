import {
  BadRequestException,
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { BlackListRepository } from 'src/models/black_list/black_list.repository';
import { UserRepository } from 'src/models/user/user.repository';
import { In } from 'typeorm';

@Injectable()
export class RateLimiterService {
  private limiter: RateLimiterMemory;

  constructor() {
    this.limiter = new RateLimiterMemory({
      points: 3, // Maksimal 10 request
      duration: 3, // Dalam 60 detik (1 menit)
    });
  }

  @InjectRepository(UserRepository)
  private userRepository: UserRepository;
  @InjectRepository(BlackListRepository)
  private blackListRepository: BlackListRepository;

  async consume(userIdOrToken: string, type: number) {
    const user = await this.userRepository.findOne({
      where: { id: +userIdOrToken },
    });
    try {
      await this.limiter.consume(userIdOrToken); // Rate limit check
    } catch (e) {
      try {
        await this.blackListRepository.insert({
          name: user.fullname,
          sender: user.hp,
          userId: user.id,
          type: type,
        });
      } catch (err) {
        // Cek kalau gagal karena duplikat (sudah pernah masuk)
        if (err.code !== '23505') {
          // Kalau bukan error duplikat, lempar balik error
          throw err;
        }

        // Sudah ada, coba cek apakah typenya 3 → ubah jadi 1
        const userBlackListTx = await this.blackListRepository.findOne({
          where: {
            sender: user.hp,
            type: In([3, 2]),
          },
        });

        if (userBlackListTx) {
          await this.blackListRepository.update(userBlackListTx.id, {
            type: 1,
          });
        }
      }

      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Silahkan Hubungi Customer Service Lebih Lanjut.',
        data: {
          message: 'Silahkan Hubungi Customer Service Lebih Lanjut.',
        },
      });
    }
  }
}
