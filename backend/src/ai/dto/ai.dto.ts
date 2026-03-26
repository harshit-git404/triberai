import { IsNotEmpty, IsString, IsOptional, IsObject } from 'class-validator';

export class AiActionProposalDto {
  @IsString()
  @IsNotEmpty()
  toolName: string;

  @IsObject()
  @IsNotEmpty()
  toolArgs: Record<string, any>;

  @IsString()
  @IsNotEmpty()
  explanation: string;
}

export class AiMessageResponseDto {
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsOptional()
  actionProposal?: AiActionProposalDto;

  @IsString()
  @IsNotEmpty()
  conversationId: string;
}

export class ExecuteActionDto {
  @IsObject()
  @IsNotEmpty()
  action: AiActionProposalDto;

  @IsString()
  @IsNotEmpty()
  conversationId: string;
}

export class ConverseDto {
    @IsString()
    @IsNotEmpty()
    message: string;

    @IsString()
    @IsOptional()
    conversationId?: string;
}
