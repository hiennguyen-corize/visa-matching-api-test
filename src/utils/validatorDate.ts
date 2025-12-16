import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';
import * as dayjs from 'dayjs';

export function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: string, _args: ValidationArguments) {
          return dayjs(value).isAfter(dayjs());
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} MUST_BE_A_FUTURE_DATE`;
        },
      },
    });
  };
}
