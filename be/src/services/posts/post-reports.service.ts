import postReportDAO from '#/daos/posts/post-reports.dao.js';
import postService from '#/services/posts/posts.service.js';
import { BadRequestError, ConflictError } from '#/utils/http-errors.js';
import type {
	PostReport,
	PostReportCreate,
} from '#/models/posts/post-reports.model.js';

class PostReportService {
	private postReportDAO = postReportDAO;

	public async report(
		userId: string,
		postId: string,
		payload: PostReportCreate,
	): Promise<PostReport> {
		await postService.assertPostExists(postId);

		if (await postService.checkPostOwner(userId, postId)) {
			throw new BadRequestError('Bạn không thể báo cáo bài viết của chính mình.');
		}

		if (await this.postReportDAO.hasReported(postId, userId)) {
			throw new ConflictError('Bạn đã báo cáo bài viết này rồi. Quản trị viên sẽ sớm xem xét.');
		}

		return this.postReportDAO.create(postId, userId, payload.reason);
	}
}

export default new PostReportService();
