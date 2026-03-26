import { MULTI_ROUTE_KEY } from '@common/decorators/param.user.decorator';
import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export default class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const multiRoute = this.reflector.get<string>(
      MULTI_ROUTE_KEY,
      context.getHandler(),
    );

    if (user) return user;

    if (multiRoute) return true;

    throw new UnauthorizedException();
  }
}
