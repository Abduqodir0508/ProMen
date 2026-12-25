export const storageLimits = {
  maxProductBytes: 4096, // Normal target ~1-3 KB, hard guard 4 KB
  maxImagesPerVariant: 6,
  maxRefLength: 300,
  defaultSizes: ['S', 'M', 'L'],
};

export function isForbiddenBinaryRef(value) {
  if (typeof value !== 'string') return true;
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed.startsWith('data:image') ||
    trimmed.startsWith('data:application') ||
    trimmed.includes(';base64,')
  );
}
