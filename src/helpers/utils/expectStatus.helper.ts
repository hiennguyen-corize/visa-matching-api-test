import { Response } from 'supertest';

export const expectStatus = (res: Response, expectedStatus: number) => {
  if (res.status !== expectedStatus) {
    console.error(`❌ Expected ${expectedStatus} but got ${res.status}`);
    console.error('Response body:', res.body);
  }
  expect(res.status).toBe(expectedStatus);
};
