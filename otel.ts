/* eslint-disable no-console */
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

const traceExporter = new OTLPTraceExporter({
  url:
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
    'http://localhost:4318/v1/traces',
});

const sdk = new NodeSDK({
  traceExporter,
  instrumentations: [getNodeAutoInstrumentations()],
  serviceName: 'visa-api',
});

sdk.start();
console.log('Tracing initialized');

process.on('SIGTERM', async () => {
  await sdk.shutdown();
  console.log('Tracing terminated');
});
process.on('SIGINT', async () => {
  await sdk.shutdown();
  console.log('Tracing terminated');
});
