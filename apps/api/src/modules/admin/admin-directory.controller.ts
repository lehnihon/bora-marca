import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminCategory,
  adminCategorySchema,
  type AdminCity,
  adminCitySchema,
  type AdminDirectory,
  adminDirectorySchema,
  type CreateCategory,
  createCategorySchema,
  type CreateCity,
  createCitySchema,
  type UpdateDirectoryEntry,
  updateDirectoryEntrySchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { AdminDirectoryService } from './admin-directory.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('admin')
@Controller('admin')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminDirectoryController {
  constructor(@Inject(AdminDirectoryService) private readonly service: AdminDirectoryService) {}

  @Get('directory')
  @ApiOperation({ summary: 'Cidades e categorias, ativas e inativas.' })
  @ApiJsonResponse(200, adminDirectorySchema)
  directory(): Promise<AdminDirectory> {
    return this.service.directory();
  }

  @Post('cities')
  @HttpCode(201)
  @ApiOperation({ summary: 'Cadastra uma cidade, ainda inativa.' })
  @ApiJsonBody(createCitySchema)
  @ApiJsonResponse(201, adminCitySchema)
  @ApiErrors(422)
  createCity(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createCitySchema)) body: CreateCity,
  ): Promise<AdminCity> {
    return this.service.createCity(actor, body);
  }

  @Patch('cities/:cityId')
  @ApiOperation({ summary: 'Renomeia, ativa ou desativa uma cidade.' })
  @ApiJsonBody(updateDirectoryEntrySchema)
  @ApiJsonResponse(200, adminCitySchema)
  @ApiErrors(404, 409, 422)
  updateCity(
    @CurrentActor() actor: Actor,
    @Param('cityId', id) cityId: string,
    @Body(new ZodPipe(updateDirectoryEntrySchema)) body: UpdateDirectoryEntry,
  ): Promise<AdminCity> {
    return this.service.updateCity(actor, cityId, body);
  }

  @Post('categories')
  @HttpCode(201)
  @ApiOperation({ summary: 'Cadastra uma categoria ou subcategoria.' })
  @ApiJsonBody(createCategorySchema)
  @ApiJsonResponse(201, adminCategorySchema)
  @ApiErrors(422)
  createCategory(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createCategorySchema)) body: CreateCategory,
  ): Promise<AdminCategory> {
    return this.service.createCategory(actor, body);
  }

  @Patch('categories/:categoryId')
  @ApiOperation({ summary: 'Renomeia, ativa ou desativa uma categoria.' })
  @ApiJsonBody(updateDirectoryEntrySchema)
  @ApiJsonResponse(200, adminCategorySchema)
  @ApiErrors(404, 422)
  updateCategory(
    @CurrentActor() actor: Actor,
    @Param('categoryId', id) categoryId: string,
    @Body(new ZodPipe(updateDirectoryEntrySchema)) body: UpdateDirectoryEntry,
  ): Promise<AdminCategory> {
    return this.service.updateCategory(actor, categoryId, body);
  }
}
