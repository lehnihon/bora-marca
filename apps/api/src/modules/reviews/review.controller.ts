import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminReviewAppeal,
  adminReviewAppealSchema,
  type AdminReviewReport,
  adminReviewReportSchema,
  type AppealReview,
  appealReviewSchema,
  type CreateReview,
  createReviewSchema,
  type OwnReview,
  ownReviewSchema,
  type PublicReview,
  cursorPageQuerySchema,
  type CursorPageQuery,
  publicReviewSchema,
  type ReportReview,
  reportReviewSchema,
  affectedIdSchema,
  type ReviewContent,
  reviewContentSchema,
  type ReviewDecision,
  reviewDecisionSchema,
  type ReviewSource,
  reviewSourceSchema,
  slugSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAccountType, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { ReviewService } from './review.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('reviews')
@Controller()
@ApiErrors(401, 404)
export class ReviewController {
  constructor(@Inject(ReviewService) private readonly service: ReviewService) {}

  @Get('me/reviews/:sourceType/:sourceId')
  @ApiOperation({ summary: 'A própria avaliação de uma contratação, se houver.' })
  @ApiJsonResponse(200, ownReviewSchema)
  mine(
    @CurrentActor() actor: Actor,
    @Param('sourceType', new ZodPipe(reviewSourceSchema)) sourceType: ReviewSource,
    @Param('sourceId', id) sourceId: string,
  ): Promise<OwnReview> {
    return this.service.mine(actor, sourceType, sourceId);
  }

  @RequireAccountType('customer')
  @Post('reviews')
  @HttpCode(201)
  @ApiOperation({ summary: 'Avalia uma contratação concluída (até 30 dias).' })
  @ApiJsonBody(createReviewSchema)
  @ApiJsonResponse(201, ownReviewSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createReviewSchema)) body: CreateReview,
  ): Promise<OwnReview> {
    return this.service.create(actor, body);
  }

  @Put('reviews/:reviewId')
  @ApiOperation({ summary: 'Edita a própria avaliação (até 7 dias).' })
  @ApiJsonBody(reviewContentSchema)
  @ApiJsonResponse(200, ownReviewSchema)
  @ApiErrors(409, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('reviewId', id) reviewId: string,
    @Body(new ZodPipe(reviewContentSchema)) body: ReviewContent,
  ): Promise<OwnReview> {
    return this.service.update(actor, reviewId, body);
  }

  @Post('reviews/:reviewId/appeal')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recurso do autor contra a ocultação (um por avaliação).' })
  @ApiJsonBody(appealReviewSchema)
  @ApiJsonResponse(200, ownReviewSchema)
  @ApiErrors(409, 422)
  appeal(
    @CurrentActor() actor: Actor,
    @Param('reviewId', id) reviewId: string,
    @Body(new ZodPipe(appealReviewSchema)) body: AppealReview,
  ): Promise<OwnReview> {
    return this.service.appeal(actor, reviewId, body);
  }

  @Get('profiles/:slug/reviews')
  @ApiOperation({ summary: 'Avaliações do negócio, da mais recente para a mais antiga.' })
  @ApiPageResponse(publicReviewSchema)
  @ApiErrors(422)
  forProfile(
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<PublicReview>> {
    return this.service.forProfile(slug, query);
  }

  @Post('reviews/:reviewId/reports')
  @HttpCode(200)
  @ApiOperation({ summary: 'Denuncia uma avaliação.' })
  @ApiJsonBody(reportReviewSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(409, 422)
  report(
    @CurrentActor() actor: Actor,
    @Param('reviewId', id) reviewId: string,
    @Body(new ZodPipe(reportReviewSchema)) body: ReportReview,
  ): Promise<{ id: string }> {
    return this.service.report(actor, reviewId, body);
  }
}

@ApiTags('admin')
@Controller('admin/review-reports')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminReviewsController {
  constructor(@Inject(ReviewService) private readonly service: ReviewService) {}

  @Get()
  @ApiOperation({ summary: 'Denúncias abertas, das mais antigas (até 100).' })
  @ApiJsonResponse(200, z.array(adminReviewReportSchema))
  queue(): Promise<AdminReviewReport[]> {
    return this.service.queue();
  }

  @Post(':reportId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Oculta a avaliação ou mantém, com motivo.' })
  @ApiJsonBody(reviewDecisionSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('reportId', id) reportId: string,
    @Body(new ZodPipe(reviewDecisionSchema)) body: ReviewDecision,
  ): Promise<{ id: string }> {
    return this.service.decide(actor, reportId, body);
  }
}

@ApiTags('admin')
@Controller('admin/review-appeals')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminReviewAppealsController {
  constructor(@Inject(ReviewService) private readonly service: ReviewService) {}

  @Get()
  @ApiOperation({ summary: 'Recursos sem decisão, dos mais antigos (até 100).' })
  @ApiJsonResponse(200, z.array(adminReviewAppealSchema))
  queue(): Promise<AdminReviewAppeal[]> {
    return this.service.appeals();
  }

  @Post(':reviewId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Restaura a avaliação ou mantém oculta, com motivo.' })
  @ApiJsonBody(reviewDecisionSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('reviewId', id) reviewId: string,
    @Body(new ZodPipe(reviewDecisionSchema)) body: ReviewDecision,
  ): Promise<{ id: string }> {
    return this.service.decideAppeal(actor, reviewId, body);
  }
}
