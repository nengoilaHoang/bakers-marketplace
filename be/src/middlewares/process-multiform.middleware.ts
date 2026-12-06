import { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import qs from 'qs';

/**
 * Convert a Multer file to a Web File object. This is used so that zod can recognize the file type.
 */
const toWebFile = async (file: Express.Multer.File): Promise<File> => {
  const buffer = file.buffer ?? (await fs.promises.readFile(file.path));
  if (file.path) {
    await fs.promises.unlink(file.path).catch(() => {});
  }
  return new File(
    [new Uint8Array(buffer)],
    file.filename || file.originalname,
    {
      type: file.mimetype,
    },
  );
};

export const processMultiform = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    if (req.is(['multipart/form-data'])) {
      console.dir(req.body, { depth: null, colors: true });
      console.dir(req.files, { depth: null, colors: true });

      const { body, files } = req;
      if (!files) {
        next();
        return;
      }
      const fileTokenPrefix = `__FILE_REF__:${crypto.randomUUID()}:`;
      const fileMap = new Map<string, File>();
      let fileIndex = 0;
      const registerFile = async (multerFile: Express.Multer.File) => {
        const token = `${fileTokenPrefix}${fileIndex++}`;
        fileMap.set(token, await toWebFile(multerFile));
        return token;
      };

      const groupedFiles: Record<string, string | string[]> = {};

      if (Array.isArray(files)) {
        const tokens = await Promise.all(files.map(registerFile));
        for (const [idx, token] of tokens.entries()) {
          const { fieldname } = files[idx];
          const existing = groupedFiles[fieldname];

          if (existing) {
            groupedFiles[fieldname] = Array.isArray(existing)
              ? [...existing, token]
              : [existing, token];
          } else {
            groupedFiles[fieldname] = token;
          }
        }
      } else if (files) {
        const tokenPromises: Promise<string>[] = [];
        for (const [, value] of Object.entries(files)) {
          tokenPromises.push(...value.map(registerFile));
        }
        const tokens = await Promise.all(tokenPromises);
        let tokenIndex = 0;
        for (const [key, value] of Object.entries(files)) {
          const tokenCount = value.length;
          const tokenSlice = tokens.slice(tokenIndex, tokenIndex + tokenCount);
          groupedFiles[key] =
            tokenSlice.length === 1 ? tokenSlice[0] : tokenSlice;
          tokenIndex += tokenCount;
        }
      }

      req.body = qs.parse(
        qs.stringify({ ...body, ...groupedFiles }, { allowDots: true }),
        {
          allowDots: true,
          decoder(str, defaultDecoder, charset, type) {
            const decoded = defaultDecoder(str, defaultDecoder, charset);
            if (type === 'value') {
              if (fileMap.has(decoded)) {
                return fileMap.get(decoded)!;
              }
              try {
                return JSON.parse(decoded);
              } catch {
                return decoded;
              }
            }
            return decoded;
          },
        },
      );

      console.dir(req.body, { depth: null, colors: true });
    }

    next();
  } catch (err) {
    next(err);
  }
};
