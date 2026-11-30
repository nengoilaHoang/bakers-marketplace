import { FilesDao } from '#/daos/files/files.dao.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isHydratableMediaIdKey = (key: string): boolean =>
  key.endsWith('MediaId');

export const isPlainObject = (
  value: unknown,
): value is Record<string, unknown> =>
  Object.prototype.toString.call(value) === '[object Object]';

const collectMediaIds = (node: unknown, ids: Set<string>): void => {
  if (Array.isArray(node)) {
    for (const item of node) {
      collectMediaIds(item, ids);
    }
    return;
  }

  if (!isPlainObject(node)) return;

  for (const [key, value] of Object.entries(node)) {
    if (
      isHydratableMediaIdKey(key) &&
      typeof value === 'string' &&
      UUID_REGEX.test(value)
    ) {
      ids.add(value);
    } else {
      collectMediaIds(value, ids);
    }
  }
};

const replaceMediaIdsWithUrls = <T>(
  node: T,
  urlById: Map<string, string>,
): T => {
  if (Array.isArray(node)) {
    return node.map((item) =>
      replaceMediaIdsWithUrls(item, urlById),
    ) as unknown as T;
  }

  if (!isPlainObject(node)) return node;

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (
      isHydratableMediaIdKey(key) &&
      typeof value === 'string' &&
      urlById.has(value)
    ) {
      const urlKey = key.replace(/Id$/, 'Url');
      result[urlKey] = urlById.get(value);
    } else {
      result[key] = replaceMediaIdsWithUrls(value, urlById);
    }
  }
  return result as T;
};

export const hydrateLayoutMediaUrls = async <T>(
  node: T,
  dao: FilesDao,
): Promise<T> => {
  const ids = new Set<string>();
  collectMediaIds(node, ids);
  if (ids.size === 0) return node;

  const files = await dao.getByIds([...ids]);
  const urlById = new Map(files.map((file) => [file.id, file.url]));
  if (urlById.size === 0) return node;

  return replaceMediaIdsWithUrls(node, urlById);
};
