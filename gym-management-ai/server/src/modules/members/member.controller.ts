import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { memberService } from './member.service.js';
import { listMembersQuerySchema } from './member.schema.js';
import type { CreateMemberInput, UpdateMemberInput } from './member.schema.js';

export class MemberController {
  async create(req: Request, res: Response): Promise<void> {
    const member = await memberService.create(req.body as CreateMemberInput);
    sendSuccess(res, member, 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listMembersQuerySchema.parse(req.query);
    const { items, meta } = await memberService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const member = await memberService.getById(req.params.id as string);
    sendSuccess(res, member);
  }

  async update(req: Request, res: Response): Promise<void> {
    const member = await memberService.update(
      req.params.id as string,
      req.body as UpdateMemberInput
    );
    sendSuccess(res, member);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await memberService.delete(req.params.id as string);
    res.status(204).send();
  }
}

export const memberController = new MemberController();
