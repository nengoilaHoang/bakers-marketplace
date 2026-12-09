import {
	EReportStatus,
	type ReportRow,
} from '#/models/moderation/reports.model.js';
import type { Knex } from 'knex';

class ReportDAO {
  public async create(
    trx: Knex.Transaction,
    reporterId: string,
    reason: string,
  ): Promise<ReportRow> {
    const [row] = await trx<ReportRow>('reports')
      .insert({
        reporterId,
        reason,
        status: EReportStatus.PENDING,
        handledBy: null,
        handledAt: null,
        note: null,
      })
      .returning('*');
    return row;
  }
}

export default new ReportDAO();
