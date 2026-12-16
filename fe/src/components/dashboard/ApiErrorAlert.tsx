import Alert from '@/components/ui/Alert';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { ApiError } from '@/lib/api';

type Issue = { message?: unknown };

function toIssues(details: unknown): string[] {
  if (!Array.isArray(details)) return [];

  return (details as Issue[])
    .filter((issue) => typeof issue?.message === 'string')
    .map((issue) => String(issue.message));
}

// Hộp lỗi sau khi gửi form: câu báo lỗi + danh sách lỗi từng trường (nếu API trả về).
export default function ApiErrorAlert({ error }: { error: unknown }) {
  const getErrorMessage = useErrorMessage();
  const message = getErrorMessage(error);
  const issues = error instanceof ApiError ? toIssues(error.details) : [];

  return (
    <Alert tone='danger' title={message}>
      {issues.length > 0 && (
        <ul className='list-disc pl-5'>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}
