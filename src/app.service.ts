import { Injectable } from '@nestjs/common';
import { trace } from '@opentelemetry/api';

@Injectable()
export class AppService {
  getHello(): string {
    const tracer = trace.getTracer('app-service-tracer');
    const span = tracer.startSpan('getHello-span');

    try {
      return 'Hello Visa matching!';
    } finally {
      span.end();
    }
  }
}
