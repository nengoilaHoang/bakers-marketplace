import {
	BadRequestError,
	HttpError,
	InternalServerError,
} from '#/utils/http-errors.js';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer, { FileFilterCallback, MulterError, Options } from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

type MulterMiddlewareOptions = {
  storage?: Options['storage'];
  limits?: Options['limits'];
  filter?: Options['fileFilter'];
};

const tag = '[Multer Middleware]';
const tmpDir = tmpdir();
const multerTmpDir = path.join(tmpDir, 'bmk');

const checkTempDir = async () => {
  if (!fs.existsSync(multerTmpDir)) {
    try {
      await fs.promises.mkdir(tmpDir, { recursive: true, mode: 0o700 });
      console.log(
        `${tag} Tempdir for bmk created successfully at:`,
        multerTmpDir,
      );
    } catch (e) {
      console.error(`${tag} Error creating temp dir:`, e);
      throw new InternalServerError(
        'Hệ thống tải tệp đang gặp sự cố. Vui lòng thử lại sau.',
      );
    }
  }
};

const diskStorage = multer.diskStorage({
  destination: async (
    _req: Request,
    _file: Express.Multer.File,
    cb: (error: Error | null, destination: string) => void,
  ) => {
    await checkTempDir();
    cb(null, tmpDir);
  },
  filename: (_, file, callback) => {
    const randomBytes = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname);
    const filename = path.basename(file.originalname, ext);
    const newName = Buffer.from(`${randomBytes}-${filename}`).toString(
      'base64',
    );
    callback(null, `${newName}${ext}`);
  },
});

const memoryStorage = multer.memoryStorage();

export const DEFAULT_DISK_STORAGE = diskStorage;
export const DEFAULT_MEMORY_STORAGE = memoryStorage;

const MAX_IMAGE_SIZE = 10 * 1024 * 1024 * 5;
const MAX_VIDEO_SIZE = 10 * 1024 * 1024 * 50;
export const MAX_DOC_SIZE = 10 * 1024 * 1024;

export const DEFAULT_IMAGE_LIMITS: Options['limits'] = {
  fileSize: MAX_IMAGE_SIZE, // 5MB
};
export const DEFAULT_VIDEO_LIMITS: Options['limits'] = {
  fileSize: MAX_VIDEO_SIZE, // 50MB
};

const DEFAULT_LIMITS = DEFAULT_IMAGE_LIMITS;

export const ALLOWED_IMAGE_TYPES = /^image\/(jpeg|jpg|png|webp)$/;
export const ALLOWED_VIDEO_TYPES = /^video\/(mp4)$/;
export const ALLOWED_DOC_TYPES = /^application\/(pdf)$/;

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.jpeg',
  '.jpg',
  '.png',
  '.gif',
  '.webp',
]);
export const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4']);
export const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf']);

export const availableFilters = {
  IMAGE_ONLY: (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    const mimetype = ALLOWED_IMAGE_TYPES.test(file.mimetype.toLowerCase());
    const extname = ALLOWED_IMAGE_EXTENSIONS.has(
      path.extname(file.originalname).toLowerCase(),
    );

    if (mimetype && extname) return cb(null, true);
    console.error(`${tag} Invalid file type for field '${file.fieldname}'.`, {
      mimetype: file.mimetype,
      originalname: file.originalname,
    });
    const err = new BadRequestError(
      `Định dạng ảnh không hỗ trợ. Chỉ nhận ảnh JPEG, JPG, PNG, GIF hoặc WEBP.`,
    );
    cb(err);
  },
  MEDIA_ONLY: (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    const mimeType = file.mimetype.toLowerCase();
    const extension = path.extname(file.originalname).toLowerCase();

    const allowedMimeTypes = [ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES];
    const allowedExtensions = [
      ...ALLOWED_IMAGE_EXTENSIONS,
      ...ALLOWED_VIDEO_EXTENSIONS,
    ];

    const isAllowedType = allowedMimeTypes.some((pattern) =>
      pattern.test(mimeType),
    );
    const isAllowedExt = allowedExtensions.includes(extension);

    // Check file type
    if (isAllowedType && isAllowedExt) {
      // Check file size
      if (ALLOWED_IMAGE_TYPES.test(mimeType)) {
        if (MAX_IMAGE_SIZE < file.size) {
          const err = new BadRequestError(
            `Ảnh phải nhỏ hơn ${MAX_IMAGE_SIZE / 1024 / 1024}MB.`,
          );
          return cb(err);
        }
      } else if (ALLOWED_VIDEO_TYPES.test(mimeType)) {
        if (MAX_VIDEO_SIZE < file.size) {
          const err = new BadRequestError(
            `Video phải nhỏ hơn ${MAX_VIDEO_SIZE / 1024 / 1024}MB.`,
          );
          return cb(err);
        }
      }
      return cb(null, true);
    }
    console.error(`${tag} Invalid file type for field '${file.fieldname}'.`, {
      mimetype: file.mimetype,
      originalname: file.originalname,
    });

    const err = new BadRequestError(
      `Định dạng tệp không hỗ trợ. Chỉ nhận ảnh JPEG, JPG, PNG, GIF, WEBP, video MP4/AVI/MOV hoặc âm thanh MP3/WAV.`,
    );

    cb(err);
  },
  DOC_ONLY: (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    const mimetype = ALLOWED_DOC_TYPES.test(file.mimetype.toLowerCase());
    const extname = ALLOWED_DOC_EXTENSIONS.has(
      path.extname(file.originalname).toLowerCase(),
    );

    if (mimetype && extname) return cb(null, true);
    console.error(`${tag} Invalid file type for field '${file.fieldname}'.`, {
      mimetype: file.mimetype,
      originalname: file.originalname,
    });
    const err = new BadRequestError(
      `Invalid file type for field '${file.fieldname}'. 
        Only PDF files are allowed.`,
    );
    cb(err);
  },
  BY_MIMETYPE: (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    const mime = file.mimetype.toLowerCase();
    if (ALLOWED_IMAGE_TYPES.test(mime))
      return availableFilters.IMAGE_ONLY(req, file, cb);
    if (ALLOWED_DOC_TYPES.test(mime))
      return availableFilters.DOC_ONLY(req, file, cb);
    if (ALLOWED_VIDEO_TYPES.test(mime))
      return availableFilters.MEDIA_ONLY(req, file, cb);
    return cb(new BadRequestError(`Unsupported file type '${file.mimetype}'.`));
  },
  ANY_FILE: (
    _req: Request,
    _file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    cb(null, true);
  },
} as const;

const mapMulterErrorToAppError = (err: Error) => {
  if (err instanceof HttpError) {
    return err;
  }
  if (err instanceof MulterError) {
    console.error(`${tag} Multer error:`, err);
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return new BadRequestError(`Tệp quá lớn.`);
      case 'LIMIT_FILE_COUNT':
        return new BadRequestError(`Quá nhiều tệp.`);
      case 'LIMIT_FIELD_KEY':
        return new BadRequestError(`Tên trường quá dài.`);
      case 'LIMIT_FIELD_VALUE':
        return new BadRequestError(`Nội dung quá dài.`);
      case 'LIMIT_FIELD_COUNT':
        return new BadRequestError(`Biểu mẫu có quá nhiều trường.`);
      case 'LIMIT_UNEXPECTED_FILE':
        return new BadRequestError(
          `Tệp không đúng chỗ hoặc định dạng không được phép.`,
        );
      case 'LIMIT_PART_COUNT':
        return new BadRequestError(`Biểu mẫu có quá nhiều trường và tệp.`);
      default:
        return new BadRequestError(`Tải tệp lên không thành công.`);
    }
  }

  console.error(`${tag} Unknown upload error:`, err);
  return new InternalServerError(
    `Tải tệp lên không thành công. Vui lòng thử lại sau.`,
  );
};

const createMulterInstance = (options: MulterMiddlewareOptions = {}) => {
  const storage = options.storage ?? DEFAULT_DISK_STORAGE;
  const limits = {
    ...DEFAULT_LIMITS,
    ...options.limits,
  };
  const fileFilter = options.filter;
  return multer({
    storage,
    limits,
    fileFilter,
  });
};

const wrapMulterMiddleware = (fn: RequestHandler) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, (err) => {
      if (err) return next(mapMulterErrorToAppError(err));
      next();
    });
  };
};

export const handleSingleUpload = (
  fieldName: string,
  options?: MulterMiddlewareOptions,
) => {
  const instance = createMulterInstance(options);
  const rawMulterMdw = instance.single(fieldName);
  return wrapMulterMiddleware(rawMulterMdw);
};

export type FieldRules = Record<
  string,
  { maxCount?: number; filter?: Options['fileFilter'] }
>;

export const handleUploadsByFields = (
  rules: FieldRules,
  options?: MulterMiddlewareOptions,
) => {
  const fields = Object.entries(rules).map(([name, opts]) => ({
    name,
    maxCount: opts.maxCount,
  }));

  const instance = createMulterInstance({
    ...options,
    filter: (req, file, cb) => {
      const rule = rules[file.fieldname];
      if (!rule) {
        return cb(
          new BadRequestError(`Unexpected file field '${file.fieldname}'.`),
        );
      }
      if (rule.filter) {
        return rule.filter(req, file, cb);
      }
      options?.filter?.(req, file, cb) ?? cb(null, true);
    },
  });

  const rawMulterMdw = instance.fields(fields);
  return wrapMulterMiddleware(rawMulterMdw);
};

export type FieldPatternRule = {
  pattern: RegExp;
  options: { maxCount?: number; filter?: Options['fileFilter'] };
};

export const handleUploadsByPatterns = (
  rules: FieldPatternRule[],
  options?: MulterMiddlewareOptions,
) => {
  // Track file count per fieldname per request safely
  const fieldCountsByReq = new WeakMap<Request, Map<string, number>>();

  const instance = createMulterInstance({
    ...options,
    filter: (req, file, cb) => {
      const match = rules.find((rule) => rule.pattern.test(file.fieldname));
      if (!match) {
        return cb(
          new BadRequestError(`Unexpected file field '${file.fieldname}'.`),
        );
      }

      // Enforce maxCount per fieldname
      if (match.options.maxCount !== undefined) {
        let counts = fieldCountsByReq.get(req);
        if (!counts) {
          counts = new Map<string, number>();
          fieldCountsByReq.set(req, counts);
        }

        const currentCount = counts.get(file.fieldname) ?? 0;
        if (currentCount >= match.options.maxCount) {
          return cb(new MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
        }
        counts.set(file.fieldname, currentCount + 1);
      }

      if (match.options.filter) {
        return match.options.filter(req, file, cb);
      }
      if (options?.filter) {
        return options.filter(req, file, cb);
      }
      cb(null, true);
    },
  });

  const rawMulterMdw = instance.any();
  return wrapMulterMiddleware(rawMulterMdw);
};

export const handleAnyUploads = (options?: MulterMiddlewareOptions) => {
  const instance = createMulterInstance(options);
  const rawMulterMdw = instance.any();
  return wrapMulterMiddleware(rawMulterMdw);
};
