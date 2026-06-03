# AI Integration

AI is optional and advisory.

Phase 1 provides only a deterministic summarizer interface and redaction helpers. Future adapters may call a local model or Google Vertex, but they must follow these rules:

- redact secrets and private paths before sending context.
- summarize evidence only.
- never decide allow, warn, or block.
- label output as advisory.
- fail closed to deterministic policy when AI is unavailable.

