import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { generateGrammarExercisesSchema } from "@english-learning/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { GrammarService } from "./grammar.service";

@ApiTags("grammar")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("grammar")
export class GrammarController {
  constructor(private readonly grammarService: GrammarService) {}

  @Post("generate")
  generateExercises(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(generateGrammarExercisesSchema))
    body: ReturnType<typeof generateGrammarExercisesSchema.parse>,
  ) {
    return this.grammarService.generateExercises(user.id, body);
  }
}
