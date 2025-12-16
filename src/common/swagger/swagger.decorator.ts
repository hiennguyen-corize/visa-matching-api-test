import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

export function ApiNotFoundResponse(exampleMessage: string) {
  return applyDecorators(
    ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Not found',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: exampleMessage },
          code: { type: 'number', example: HttpStatus.NOT_FOUND },
        },
      },
    }),
  );
}

export function ApiForbiddenResponse(exampleMessage: string) {
  return applyDecorators(
    ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: 'Forbidden',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: exampleMessage },
          code: { type: 'number', example: HttpStatus.FORBIDDEN },
        },
      },
    }),
  );
}

export function ApiBadRequestResponse(exampleMessage: string) {
  return applyDecorators(
    ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Bad request',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: exampleMessage },
          code: { type: 'number', example: HttpStatus.BAD_REQUEST },
        },
      },
    }),
  );
}

export function ApiUnauthorizeResponse(exampleMessage: string) {
  return applyDecorators(
    ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Unauthorized',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: exampleMessage },
          code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
        },
      },
    }),
  );
}

export function ApiConflictResponse(exampleMessage: string) {
  return applyDecorators(
    ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'Conflict',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: exampleMessage },
          code: { type: 'number', example: HttpStatus.CONFLICT },
        },
      },
    }),
  );
}
