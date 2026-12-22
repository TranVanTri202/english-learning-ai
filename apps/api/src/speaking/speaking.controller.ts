import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import {
  createCustomSpeakingSessionSchema,
  liveCallSaveSessionSchema,
  liveCallTurnRequestSchema,
  roleplayTurnRequestSchema,
  sendSpeakingTurnSchema,
  startSpeakingSessionSchema,
  type CreateCustomSpeakingSessionDto,
  type LiveCallSaveSessionDto,
  type LiveCallTurnRequestDto,
  type RoleplayTurnRequestDto,
  type SendSpeakingTurnDto,
  type StartSpeakingSessionDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { LiveCallService } from "./live-call.service";
import { SpeakingService } from "./speaking.service";

@ApiTags("Speaking")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("speaking")
export class SpeakingController {
  constructor(
    private readonly speakingService: SpeakingService,
    private readonly liveCallService: LiveCallService,
  ) {}

  @Post("live/stt")
  @UseInterceptors(FileInterceptor("audio", { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: "Transcribe a single live call voice turn using Groq Whisper (EN + VI)" })
  liveStt(@UploadedFile() file?: Express.Multer.File) {
    return this.liveCallService.transcribeAudio(
      file?.buffer ?? Buffer.alloc(0),
      file?.mimetype ?? "audio/webm",
    );
  }

  @Post("live/turn")
  @ApiOperation({ summary: "Stream a fast bilingual/English AI tutor reply via SSE" })
  liveTurn(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(liveCallTurnRequestSchema)) dto: LiveCallTurnRequestDto,
    @Res() res: Response,
  ) {
    return this.liveCallService.streamTurn(user.id, dto, res);
  }

  @Post("live/save")
  @ApiOperation({ summary: "Save a completed English Live call to SpeakingSession history" })
  saveLiveSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(liveCallSaveSessionSchema)) dto: LiveCallSaveSessionDto,
  ) {
    return this.liveCallService.saveSession(user.id, dto);
  }

  @Post("roleplay/turn")
  @ApiOperation({ summary: "Send a learner speech/text turn and get an AI roleplay reply + feedback" })
  roleplayTurn(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(roleplayTurnRequestSchema)) dto: RoleplayTurnRequestDto,
  ) {
    return this.speakingService.generateRoleplayTurn(user.id, dto);
  }

  @Get("scenarios")
  @ApiOperation({ summary: "List curated speaking scenarios stored in DB" })
  listScenarios() {
    return this.speakingService.listCuratedScenarios();
  }

  @Get("sessions")
  @ApiOperation({ summary: "List all in-progress and completed speaking sessions stored in DB" })
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.speakingService.listSessions(user.id);
  }

  @Post("sessions/start")
  @ApiOperation({ summary: "Resume an active session for a scenario or create a new one in DB" })
  startSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(startSpeakingSessionSchema)) dto: StartSpeakingSessionDto,
  ) {
    return this.speakingService.startSession(user.id, dto);
  }

  @Post("sessions/custom")
  @ApiOperation({ summary: "Generate a realistic AI custom roleplay scenario and persist it in DB" })
  createCustomSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCustomSpeakingSessionSchema))
    dto: CreateCustomSpeakingSessionDto,
  ) {
    return this.speakingService.createCustomSession(user.id, dto);
  }

  @Post("sessions/:id/turn")
  @ApiOperation({ summary: "Submit a turn in a persisted speaking session and get AI reply + real score & goals" })
  sendSessionTurn(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") sessionId: string,
    @Body(new ZodValidationPipe(sendSpeakingTurnSchema)) dto: SendSpeakingTurnDto,
  ) {
    return this.speakingService.sendSessionTurn(user.id, sessionId, dto);
  }

  @Post("sessions/:id/finish")
  @ApiOperation({ summary: "Complete a speaking session and archive it to history" })
  finishSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") sessionId: string,
  ) {
    return this.speakingService.finishSession(user.id, sessionId);
  }

  @Delete("sessions/:id")
  @ApiOperation({ summary: "Delete a speaking session (used for Restart or cleanup)" })
  deleteSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") sessionId: string,
  ) {
    return this.speakingService.deleteSession(user.id, sessionId);
  }
}
