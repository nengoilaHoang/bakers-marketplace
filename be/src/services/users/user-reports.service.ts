import userReportDAO from '#/daos/users/user-reports.dao.js';
import userDAO from '#/daos/users/users.dao.js';
import type {
	UserReport,
	UserReportCreate,
} from '#/models/users/user-reports.model.js';
import {
	BadRequestError,
	ConflictError,
	NotFoundError,
} from '#/utils/http-errors.js';

class UserReportService {
  private readonly userReportDAO = userReportDAO;

  public async report(
    reporterId: string,
    targetUserId: string,
    payload: UserReportCreate,
  ): Promise<UserReport> {
    if (reporterId === targetUserId) {
      throw new BadRequestError('Bạn không thể báo cáo chính mình.');
    }

    if (!(await userDAO.getById(targetUserId))) {
      throw new NotFoundError('Không tìm thấy người dùng.');
    }

    if (await this.userReportDAO.hasPendingReport(targetUserId, reporterId)) {
      throw new ConflictError('Bạn đã báo cáo người dùng này rồi. Quản trị viên sẽ sớm xem xét.');
    }

    return this.userReportDAO.create(targetUserId, reporterId, payload.reason);
  }
}

export default new UserReportService();
