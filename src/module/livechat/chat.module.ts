import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatModule } from 'src/models/chat/chat.module';
import { CommonServiceModule } from '@common/services/common.module';

@Module({
  controllers: [ChatController],
  providers: [ChatService],
  imports: [ChatModule, CommonServiceModule],
})
export class LiveChatModule {}
