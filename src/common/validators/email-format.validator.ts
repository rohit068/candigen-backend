import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';
import { isValidEmailFormat } from './email-normalize';

export function IsEmailFormat(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isEmailFormat',
      target: object.constructor,
      propertyName,
      options: validationOptions ?? { message: 'Invalid email format' },
      validator: {
        validate(value: unknown, _args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          return isValidEmailFormat(value);
        },
        defaultMessage() {
          return 'Invalid email format';
        },
      },
    });
  };
}
