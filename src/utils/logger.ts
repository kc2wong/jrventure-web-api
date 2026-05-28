import { trace, isSpanContextValid } from '@opentelemetry/api';
import pino from 'pino';
import pinoPretty from 'pino-pretty';
import type { PrettyOptions } from 'pino-pretty';

const traceContext = (): { trace_id: string; span_id: string } => {
  const span = trace.getActiveSpan();
  if (!span) {
    return { trace_id: '-', span_id: '-' };
  }
  const ctx = span.spanContext();
  if (!isSpanContextValid(ctx)) {
    return { trace_id: '-', span_id: '-' };
  }
  return { trace_id: ctx.traceId, span_id: ctx.spanId };
};

const messageFormat: PrettyOptions['messageFormat'] = (log, messageKey) => {
  const traceId = String(log['trace_id'] ?? '-');
  const spanId = String(log['span_id'] ?? '-');
  const levelMap: Record<number, string> = {
    10: 'TRACE',
    20: 'DEBUG',
    30: 'INFO',
    40: 'WARN',
    50: 'ERROR',
    60: 'FATAL',
  };
  const level = levelMap[log['level'] as number] ?? 'INFO';
  const skip = new Set([
    'pid',
    'hostname',
    'time',
    'level',
    'trace_id',
    'span_id',
    messageKey,
  ]);
  const extras = Object.entries(log)
    .filter(([k]) => !skip.has(k))
    .map(
      ([k, v]) =>
        `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`,
    )
    .join(' ');
  return `trace_id=${traceId} span_id=${spanId}  ${level} [${String(log[messageKey] ?? '')}]${extras ? ' ' + extras : ''}`;
};

export const baseLogger = pino(
  process.env['ENV'] === 'local'
    ? pinoPretty({
        colorize: true,
        translateTime: 'yyyy-mm-dd HH:MM:ss.l',
        // ignore: 'pid,hostname,level,time,trace_id,span_id',
        messageFormat,
        hideObject: true,
      })
    : { level: 'info' },
);


const wrap =
  (level: 'info' | 'error' | 'warn' | 'debug' | 'trace') =>
  (msg: string, obj?: object) =>
    baseLogger[level]({ ...traceContext(), ...(obj ?? {}) }, msg);

export const logger = {
  info: wrap('info'),
  error: wrap('error'),
  warn: wrap('warn'),
  debug: wrap('debug'),
  trace: wrap('trace'),
};
