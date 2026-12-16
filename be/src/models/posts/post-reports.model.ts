import { z } from 'zod';

import {
	ReportSchema,
	type ReportStatus,
} from '#/models/reports/reports.model.js';
import { ReportCreateSchema, ReportData } from '../moderation/reports.model.js';

export const PostReportSchema = ReportSchema.extend({
  targetPostId: z.uuidv4(),
});

export const PostReportCreateSchema = ReportCreateSchema.pick({
  reason: true,
});

export type PostReportData = z.infer<typeof PostReportSchema>;
export type PostReportCreate = z.infer<typeof PostReportCreateSchema>;

export class PostReport implements PostReportData {
  id!: string;
  targetPostId!: string;
  reporterId?: string | null;
  reason!: string;
  status?: ReportStatus;
  handledBy?: string | null;
  handledAt?: Date | null;
  note?: string | null;
  createdAt?: Date;

  constructor(data: ReportData & { targetPostId: string }) {
    Object.assign(this, data);
  }
}
