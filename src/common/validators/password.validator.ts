import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

/**
 * Password: min 8, max 128 chars; at least 1 uppercase, 1 number, 1 special char.
 * Spaces allowed (no trim requirement).
 */
export function IsStrongPassword(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      target: object.constructor,
      propertyName,
      options: validationOptions ?? { message: 'Password does not meet requirements' },
      validator: {
        validate(value: unknown, _args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          if (value.length < 8 || value.length > 128) return false;
          if (!/[A-Z]/.test(value)) return false;
          if (!/[0-9]/.test(value)) return false;
          if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(value)) return false;
          return true;
        },
        defaultMessage(args: ValidationArguments) {
          return (args.constraints?.[0] as string) ?? 'Password does not meet requirements';
        },
      },
    });
  };
}
