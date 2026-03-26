import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

export const MULTI_ROUTE_KEY = 'multi';
export const MultiRoute = () => SetMetadata(MULTI_ROUTE_KEY, true);
