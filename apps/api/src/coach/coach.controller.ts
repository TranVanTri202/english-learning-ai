import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  askCoachTutorSchema,
  createCoachSessionSchema,
  reportCoachAttemptSchema,
  requestCoachHintSchema,
  reviewCoachReportSchema,
  startCoachExamSchema,
  startCoachPlacementSchema,
  submitCoachAttemptSchema,
  submitCoachExamSchema,
  submitCoachPlacementAnswerSchema,
  updateCoachProfileSchema,
  type AskCoachTutorDto,
  type CoachAttemptReportResponseDto,
  type CoachExamDto,
  type CoachExamResultDto,
  type CoachGraduationReportDto,
  type CoachHintResponseDto,
  type CoachMistakeItemDto,
  type CoachPlacementAnswerResponseDto,
  type CoachPlacementSessionDto,
  type CoachProfileDto,
  type CoachReviewItemDto,
  type CoachRoadmapResponseDto,
  type CoachSessionDto,
  type CoachSubmitAttemptResponseDto,
  type CoachTutorReplyDto,
  type CompleteCoachPlacementResponseDto,
  type CreateCoachSessionDto,
  type ReportCoachAttemptDto,
  type RequestCoachHintDto,
  type ReviewCoachReportDto,
  type StartCoachExamDto,
  type StartCoachPlacementDto,
  type SubmitCoachAttemptDto,
  type SubmitCoachExamDto,
  type SubmitCoachPlacementAnswerDto,
  type UpdateCoachProfileDto,
} from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { CoachService } from "./coach.service";

@ApiTags("coach")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("coach")
export class CoachController {
  constructor(private readonly coachService: CoachService) {}

  @Get("profile")
  @ApiOperation({ summary: "Get learner Luma Coach v3.1 profile" })
  getProfile(@CurrentUser() user: AuthenticatedUser): Promise<CoachProfileDto> {
    return this.coachService.getProfile(user.id);
  }

  @Put("profile")
  @ApiOperation({ summary: "Update learner Coach mode, goal, microphone, or target level" })
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateCoachProfileSchema))
    dto: UpdateCoachProfileDto,
  ): Promise<CoachProfileDto> {
    return this.coachService.updateProfile(user.id, dto);
  }

  @Get("roadmap")
  @ApiOperation({ summary: "Get CEFR A1-C2 / specialized mastery roadmap and Mastery Gate readiness" })
  getRoadmap(
    @CurrentUser() user: AuthenticatedUser,
    @Query("curriculumCode") curriculumCode?: string,
  ): Promise<CoachRoadmapResponseDto> {
    return this.coachService.getRoadmap(user.id, curriculumCode?.trim() || undefined);
  }

  @Post("placement/start")
  @ApiOperation({ summary: "Start adaptive placement assessment (supports Option A no-mic)" })
  startPlacement(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(startCoachPlacementSchema))
    dto: StartCoachPlacementDto,
  ): Promise<CoachPlacementSessionDto> {
    return this.coachService.startPlacement(user.id, dto);
  }

  @Post("placement/:examId/answer")
  @ApiOperation({ summary: "Submit an adaptive placement answer" })
  submitPlacementAnswer(
    @CurrentUser() user: AuthenticatedUser,
    @Param("examId") examId: string,
    @Body(new ZodValidationPipe(submitCoachPlacementAnswerSchema))
    dto: SubmitCoachPlacementAnswerDto,
  ): Promise<CoachPlacementAnswerResponseDto> {
    return this.coachService.submitPlacementAnswer(user.id, examId, dto);
  }

  @Post("placement/:examId/complete")
  @ApiOperation({ summary: "Finalize adaptive placement and initialize learning roadmap" })
  completePlacement(
    @CurrentUser() user: AuthenticatedUser,
    @Param("examId") examId: string,
  ): Promise<CompleteCoachPlacementResponseDto> {
    return this.coachService.completePlacement(user.id, examId);
  }

  @Post("sessions/next")
  @ApiOperation({ summary: "Create next adaptive Coach learning session (idempotent)" })
  createNextSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCoachSessionSchema))
    dto: CreateCoachSessionDto,
  ): Promise<CoachSessionDto> {
    return this.coachService.createNextSession(user.id, dto);
  }

  @Get("sessions/active")
  @ApiOperation({ summary: "Get learner's latest IN_PROGRESS Coach session (for seamless F5 reload recovery)" })
  getActiveSession(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CoachSessionDto | null> {
    return this.coachService.getActiveSession(user.id);
  }

  @Get("sessions/:sessionId")
  @ApiOperation({ summary: "Get Coach session by ID (owner only)" })
  getSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param("sessionId") sessionId: string,
  ): Promise<CoachSessionDto> {
    return this.coachService.getSession(user.id, sessionId);
  }

  @Post("sessions/:sessionId/hint")
  @ApiOperation({ summary: "Request a server-tracked hint (tier 1..3) for a session item" })
  requestHint(
    @CurrentUser() user: AuthenticatedUser,
    @Param("sessionId") sessionId: string,
    @Body(new ZodValidationPipe(requestCoachHintSchema))
    dto: RequestCoachHintDto,
  ): Promise<CoachHintResponseDto> {
    return this.coachService.requestHint(user.id, sessionId, dto);
  }

  @Post("sessions/:sessionId/ask")
  @ApiOperation({ summary: "Ask Luma 1-on-1 AI Tutor a live question about the current exercise" })
  askTutor(
    @CurrentUser() user: AuthenticatedUser,
    @Param("sessionId") sessionId: string,
    @Body(new ZodValidationPipe(askCoachTutorSchema))
    dto: AskCoachTutorDto,
  ): Promise<CoachTutorReplyDto> {
    return this.coachService.askTutor(user.id, sessionId, dto);
  }

  @Post("sessions/:sessionId/submit")
  @ApiOperation({ summary: "Submit a session block attempt with server-trust hints, idempotency, and graceful PENDING_GRADE fallback" })
  submitAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param("sessionId") sessionId: string,
    @Body(new ZodValidationPipe(submitCoachAttemptSchema))
    dto: SubmitCoachAttemptDto,
  ): Promise<CoachSubmitAttemptResponseDto> {
    return this.coachService.submitAttempt(user.id, sessionId, dto);
  }

  @Post("exams/start")
  @ApiOperation({ summary: "Start Level-Up, Challenge, Weekly, or Supplemental Speaking exam (enforces Mastery Gate 403)" })
  startExam(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(startCoachExamSchema)) dto: StartCoachExamDto,
  ): Promise<CoachExamDto> {
    return this.coachService.startExam(user.id, dto);
  }

  @Post("exams/:examId/submit")
  @ApiOperation({ summary: "Submit exam answers and evaluate level promotion or remedial plan" })
  submitExam(
    @CurrentUser() user: AuthenticatedUser,
    @Param("examId") examId: string,
    @Body(new ZodValidationPipe(submitCoachExamSchema)) dto: SubmitCoachExamDto,
  ): Promise<CoachExamResultDto> {
    return this.coachService.submitExam(user.id, examId, dto);
  }

  @Post("attempts/:attemptId/report")
  @ApiOperation({ summary: "Report a potentially invalid Coach question (4-state workflow)" })
  reportAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param("attemptId") attemptId: string,
    @Body(new ZodValidationPipe(reportCoachAttemptSchema))
    dto: ReportCoachAttemptDto,
  ): Promise<CoachAttemptReportResponseDto> {
    return this.coachService.reportAttempt(user.id, attemptId, dto);
  }

  @Patch("admin/reports/:attemptId")
  @UseGuards(RolesGuard)
  @Roles("ADMIN")
  @ApiOperation({ summary: "Admin review of reported question; CONFIRMED_INVALID recomputes learner mastery" })
  reviewReport(
    @CurrentUser() admin: AuthenticatedUser,
    @Param("attemptId") attemptId: string,
    @Body(new ZodValidationPipe(reviewCoachReportSchema))
    dto: ReviewCoachReportDto,
  ): Promise<CoachAttemptReportResponseDto> {
    return this.coachService.reviewAttemptReport(admin.id, attemptId, dto);
  }

  @Get("mistakes")
  @ApiOperation({ summary: "List learner's tracked concept mistakes" })
  listMistakes(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CoachMistakeItemDto[]> {
    return this.coachService.listMistakes(user.id);
  }

  @Get("reviews/due")
  @ApiOperation({ summary: "List due FSRS spaced-repetition reviews for Coach competencies" })
  listDueReviews(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CoachReviewItemDto[]> {
    return this.coachService.listDueReviews(user.id);
  }

  @Get("reports/graduation")
  @ApiOperation({ summary: "Get Stage Graduation Report for current CEFR or Specialized Track" })
  getGraduationReport(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CoachGraduationReportDto> {
    return this.coachService.getGraduationReport(user.id);
  }
}
