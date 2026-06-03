const SECRET_PATTERNS = [
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/g,
  /\bnpm_[A-Za-z0-9]{20,}\b/g,
  /\bsk-[A-Za-z0-9_-]{20,}\b/g,
  /\b[A-Z0-9._%+-]+@(?:[A-Z0-9-]+\.)+[A-Z]{2,}\b/gi,
  /(?:[A-Za-z]:\\\\Users\\\\)[^\\\s"]+/g,
  /(?:[A-Za-z]:\\Users\\)[^\\\s]+/g,
  /\/home\/[^/\s]+/g,
];

export function redactSensitiveText(input: string): string {
  return SECRET_PATTERNS.reduce((text, pattern) => text.replace(pattern, "[redacted]"), input);
}
