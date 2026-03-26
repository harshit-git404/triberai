import { Controller, Post, Body, UseGuards, Request, Logger } from '@nestjs/common';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ConverseDto, ExecuteActionDto } from './dto/ai.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly aiService: AiService) {}

  @Post('converse')
  async converse(@Body() converseDto: ConverseDto, @Request() req) {
    this.logger.log(`Received message from user ${req.user.id}: "${converseDto.message}"`);
    return this.aiService.converse(
      req.user.id,
      converseDto.message,
      converseDto.conversationId,
    );
  }

  @Post('execute-action')
  async executeAction(@Body() executeActionDto: ExecuteActionDto, @Request() req) {
    return this.aiService.executeAction(
      req.user.id,
      executeActionDto.conversationId,
      executeActionDto.action,
    );
  }

  @Post('decline-action')
  async declineAction(@Body() body: { conversationId: string }, @Request() req) {
    return this.aiService.declineAction(
      req.user.id,
      body.conversationId,
    );
  }
}







