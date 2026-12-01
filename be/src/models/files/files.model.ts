import { z } from 'zod';

export const FileTableSchema = z.object({
  id: z.uuidv4().readonly(),
  displayName: z.string().trim().min(3).max(255).nullable(),
  originalName: z.string().trim().min(3).max(255).nullable(),
  url: z.url().max(2048),
  contentType: z.string().nullable(),
  extName: z.string().nullable(),
  size: z
    .union([z.string().regex(/^\d+$/), z.number().int().nonnegative()])
    .nullable()
    .transform((value) => (value === null ? null : String(value))),
  checksum: z.string().length(64).nullable(),
  uploadedAt: z.date().nullable(),
  createdAt: z.date().readonly().optional(),
});

export const FileSchema = FileTableSchema;

export type FileRow = z.infer<typeof FileTableSchema>;
export type FileData = z.infer<typeof FileSchema>;

export class File implements FileData {
  id!: string;
  displayName!: string | null;
  originalName!: string | null;
  url!: string;
  contentType!: string | null;
  extName!: string | null;
  size!: string | null;
  checksum!: string | null;
  uploadedAt!: Date | null;
  createdAt?: Date;

  constructor(data: FileData) {
    Object.assign(this, data);
  }
}
