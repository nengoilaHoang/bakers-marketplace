/**
 * Recursively extracts Blob/File values from `value`, appends them to `formData`
 * under their dot-path keys, and returns the remaining JSON-serializable structure.
 */
export function extractBlobs(
  value: unknown,
  formData: FormData,
  path = '',
): unknown {
  if (value instanceof Blob) {
    const ext = value.type.split('/')[1] || 'bin';
    const filename = value instanceof File ? value.name : `${path}.${ext}`;
    formData.append(path, value, filename);
    return undefined; // so that qs doesn't merge the filename and File into an array
  }

  if (Array.isArray(value)) {
    return value.map((item, idx) =>
      extractBlobs(item, formData, `${path}.${idx}`),
    );
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .map(([k, v]) => [k, extractBlobs(v, formData, path ? `${path}.${k}` : k)])
        .filter(([, v]) => v !== undefined),
    );
  }

  return value;
}
