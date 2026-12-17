import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  addCoreVocabularySchema,
  aiGenerateDeckWordsSchema,
  bulkAddDeckWordsSchema,
  createCustomDeckSchema,
  quickAddVocabularySchema,
  saveVocabularySchema,
  updateCustomDeckSchema,
  updateUserVocabularySchema,
  vocabularyLookupRequestSchema,
  type AddCoreVocabularyDto,
  type AddCoreVocabularyResultDto,
  type AiGenerateDeckWordsDto,
  type BulkAddDeckWordsDto,
  type CoreVocabularyListDto,
  type CreateCustomDeckDto,
  type CustomDeckListDto,
  type CustomVocabDeckDto,
  type PaginatedVocabularyDto,
  type QuickAddVocabularyDto,
  type QuickAddVocabularyResultDto,
  type SaveVocabularyDto,
  type UpdateCustomDeckDto,
  type UpdateUserVocabularyDto,
  type UserVocabularyItemDto,
  type VocabularyLookupRequestDto,
  type VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import type { VocabStatus } from "@prisma/client";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { VocabularyService } from "./vocabulary.service";

@ApiTags("vocabulary")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("vocabulary")
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Post("lookup")
  @ApiOperation({ summary: "Lookup a word or phrase with cached AI explanation" })
  lookup(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(vocabularyLookupRequestSchema))
    dto: VocabularyLookupRequestDto,
  ): Promise<VocabularyLookupResponseDto> {
    return this.vocabularyService.lookup(user.id, dto);
  }

  @Post("save")
  @ApiOperation({ summary: "Save a vocabulary item to personal collection" })
  save(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(saveVocabularySchema)) dto: SaveVocabularyDto,
  ): Promise<UserVocabularyItemDto> {
    return this.vocabularyService.saveForUser(user.id, dto);
  }

  @Get("catalog/tracks")
  @ApiOperation({ summary: "List curated vocabulary tracks and topics from database" })
  listCatalogTracks() {
    return this.vocabularyService.listCatalogTracks();
  }

  @Get("catalog/topics/:topicSlug/words")
  @ApiOperation({ summary: "List paginated vocabulary words for a curated topic from database" })
  listCatalogTopicWords(
    @Param("topicSlug") topicSlug: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
    @Query("cefr") cefr?: string,
  ) {
    return this.vocabularyService.listCatalogTopicWords(topicSlug, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
      cefr,
    });
  }

  @Get("core")
  @ApiOperation({ summary: "List curated common conversational vocabulary with saved status" })
  listCore(
    @CurrentUser() user: AuthenticatedUser,
    @Query("topic") topic?: string,
    @Query("cefrLevel") cefrLevel?: string,
    @Query("search") search?: string,
  ): Promise<CoreVocabularyListDto> {
    return this.vocabularyService.listCoreForUser(user.id, {
      topic,
      cefrLevel,
      search,
    });
  }

  @Post("core/add")
  @ApiOperation({ summary: "Batch-add curated vocabulary words with deduplication" })
  addCore(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(addCoreVocabularySchema)) dto: AddCoreVocabularyDto,
  ): Promise<AddCoreVocabularyResultDto> {
    return this.vocabularyService.addCoreForUser(user.id, dto);
  }

  @Post("quick-add")
  @ApiOperation({ summary: "Lookup and add a custom word with anti-duplicate check" })
  quickAdd(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(quickAddVocabularySchema)) dto: QuickAddVocabularyDto,
  ): Promise<QuickAddVocabularyResultDto> {
    return this.vocabularyService.quickAddForUser(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: "List user's saved vocabulary" })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("search") search?: string,
    @Query("status") status?: VocabStatus,
    @Query("dueOnly") dueOnly?: string,
  ): Promise<PaginatedVocabularyDto> {
    return this.vocabularyService.listForUser(user.id, {
      search,
      status,
      dueOnly: dueOnly === "true",
    });
  }

  @Get("decks")
  @ApiOperation({ summary: "List user's custom decks and community public decks" })
  listDecks(@CurrentUser() user: AuthenticatedUser): Promise<CustomDeckListDto> {
    return this.vocabularyService.listCustomDecks(user.id);
  }

  @Post("decks")
  @ApiOperation({ summary: "Create a custom vocabulary deck" })
  createDeck(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCustomDeckSchema)) dto: CreateCustomDeckDto,
  ): Promise<CustomVocabDeckDto> {
    return this.vocabularyService.createCustomDeck(user.id, dto);
  }

  @Patch("decks/:id")
  @ApiOperation({ summary: "Update a custom deck (title, cover, public/private share, words)" })
  updateDeck(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateCustomDeckSchema)) dto: UpdateCustomDeckDto,
  ): Promise<CustomVocabDeckDto> {
    return this.vocabularyService.updateCustomDeck(user.id, id, dto);
  }

  @Delete("decks/:id")
  @ApiOperation({ summary: "Delete a custom deck" })
  deleteDeck(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<{ deleted: boolean }> {
    return this.vocabularyService.deleteCustomDeck(user.id, id);
  }

  @Post("decks/:id/bulk-add")
  @ApiOperation({ summary: "Bulk-add up to 150 pasted words into a custom deck" })
  bulkAddDeckWords(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(bulkAddDeckWordsSchema)) dto: BulkAddDeckWordsDto,
  ): Promise<CustomVocabDeckDto> {
    return this.vocabularyService.bulkAddCustomDeckWords(user.id, id, dto);
  }

  @Post("decks/:id/ai-generate")
  @ApiOperation({ summary: "AI-generate 20/50/100 words by topic into a custom deck" })
  aiGenerateDeckWords(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(aiGenerateDeckWordsSchema)) dto: AiGenerateDeckWordsDto,
  ): Promise<CustomVocabDeckDto> {
    return this.vocabularyService.aiGenerateCustomDeckWords(user.id, id, dto);
  }

  @Post("decks/:id/clone")
  @ApiOperation({ summary: "Clone a public community deck into user's own private decks" })
  cloneDeck(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<CustomVocabDeckDto> {
    return this.vocabularyService.cloneCustomDeck(user.id, id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update saved vocabulary tags, notes, or status" })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateUserVocabularySchema))
    dto: UpdateUserVocabularyDto,
  ): Promise<UserVocabularyItemDto> {
    return this.vocabularyService.updateForUser(user.id, id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a saved vocabulary item" })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
  ): Promise<void> {
    return this.vocabularyService.deleteForUser(user.id, id);
  }
}
