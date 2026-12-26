import { Controller, Get, Post, Patch, Delete, Query, Param, Body, UseGuards, Request } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get('public')
  findPublic(@Query('gameId') gameId: string, @Query('pin') pin: string) {
    return this.questionsService.findPublic(gameId, pin);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@Query('gameId') gameId: string | undefined, @Query('summary') summary: string | undefined, @Request() req: any) {
    // ?summary=true leaves out the media, for pages that only show text
    return this.questionsService.findAll(gameId, req.user._id.toString(), req.user.role, summary === 'true');
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.questionsService.findOne(id, req.user._id.toString(), req.user.role);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() body: Record<string, any>, @Request() req: any) {
    const { gameId, ...data } = body;
    return this.questionsService.create(gameId, data, req.user._id.toString(), req.user.role);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('reorder')
  reorder(@Body('gameId') gameId: string, @Body('ids') ids: unknown, @Request() req: any) {
    return this.questionsService.reorder(gameId, ids, req.user._id.toString(), req.user.role);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Record<string, any>, @Request() req: any) {
    return this.questionsService.update(id, data, req.user._id.toString(), req.user.role);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: any) {
    return this.questionsService.remove(id, req.user._id.toString(), req.user.role);
  }
}
