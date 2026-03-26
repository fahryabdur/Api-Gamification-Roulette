import { CommonService } from '@common/services/common.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CreateChatDTO,
  UpdateRatingChatDTO,
  WebhookDTO,
} from 'src/dto/chat.dto';
import { PaginateDTO, PaginateSearchDTO } from 'src/dto/master.dto';
import { ChatRepository } from 'src/models/chat/chat.repository';

@Injectable()
export class ChatService {
  constructor(private readonly commonService: CommonService) {}
  @InjectRepository(ChatRepository)
  private chatRepository: ChatRepository;

  async chatById(user, id: number) {
    const chat = await this.chatRepository
      .createQueryBuilder('chat')
      .innerJoinAndSelect('chat.user', 'user')
      .select([
        'chat.id AS id',
        'chat.conversationId AS conversation_id',
        'chat.sourceId AS source_id',
        'chat.pubsub_token AS pubsub_token',
        'chat.status AS status',
      ])
      .where('user.id = :userId AND chat.conversationId = :id', {
        userId: user.id,
        id,
      })
      .getRawOne();

    return chat;
  }

  async chat(param: PaginateSearchDTO, user) {
    const { page, rowPerPage, key } = param;

    const getCountAll = await this.chatRepository
      .createQueryBuilder('chat')
      .innerJoin('chat.topic', 'topic') // Join ke tabel topic
      .where('chat.userId = :id', { id: user.id }) // Kondisi userId
      .andWhere(key ? 'topic.title ILIKE :key' : '1=1', { key: `%${key}%` }) // Kondisi key jika tersedia
      .getCount(); // Menghitung jumlah data

    const pagination = await this.commonService.pagination(
      page,
      rowPerPage,
      getCountAll,
    );

    const firstData = rowPerPage * page;

    const query = this.chatRepository
      .createQueryBuilder('chat')
      .innerJoin('chat.topic', 'topic')
      .select([
        'chat.id AS id',
        'chat.conversationId AS conversation_id',
        'chat.sourceId AS source_id',
        'topic.title AS title',
        'chat.rating AS rating',
        'chat.status AS status',
        'chat.created_at AS created_at',
      ])
      .where('chat.userId = :id', { id: user.id });

    // Tambahkan kondisi jika `key` tersedia
    if (key) {
      query.andWhere('topic.title LIKE :key', { key: `%${key}%` });
    }
    const data = await query
      .orderBy('chat.id', 'DESC')
      .limit(rowPerPage)
      .offset(firstData)
      .getRawMany();

    return {
      data: {
        data,
        totalData: pagination.totalData,
        totalPage: pagination.totalPage,
        dataPerPage: +pagination.dataPerPage,
      },
    };
  }

  async createChat(user, param: CreateChatDTO) {
    await this.chatRepository.insert({
      userId: user?.id ? user.id : null,
      topicId: param.topicId,
      sourceId: param.sourceId,
      conversationId: param.conversationId,
      name: param.name,
      phone: param.phone,
      pubsub_token: param.pubsub_token,
    });
  }

  async updateRatingChat(user, id: number, param: UpdateRatingChatDTO) {
    await this.chatRepository.update(
      {
        conversationId: id,
        userId: user.id,
      },
      { rating: param.rating, status: 0 },
    );
  }

  async webhook(param: WebhookDTO) {
    const getChat = await this.chatRepository.findOne({
      where: { conversationId: param.id },
    });

    if (getChat) {
      const checkAgentAvailable = getChat.agentId;
      const checkActiveStatus = getChat.status === 1;

      if (!checkAgentAvailable && param.meta?.assignee?.id) {
        await this.chatRepository.update(
          { conversationId: param.id },
          { agentId: param.meta.assignee.id },
        );
      }

      if (checkActiveStatus && param.status === 'resolved') {
        await this.chatRepository.update(
          {
            conversationId: param.id,
          },
          { rating: 5, status: 0 },
        );
      }
    }
  }
}
