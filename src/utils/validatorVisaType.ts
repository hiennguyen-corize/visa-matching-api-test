import { registerDecorator, ValidationOptions } from 'class-validator';
import { CheckListDto, TypeGroupDto } from 'src/visaTypes/dto/visaType.dto';

const ROOT_KEYS = ['checkList'] as const;
const TYPE_GROUP_KEYS = ['typeGroup', 'documentGroups'] as const;
const GROUP_KEYS = ['name', 'documents'] as const;
const ITEM_KEYS = ['name', 'checked', 'options'] as const;
const OPTION_KEYS = ['id', 'name', 'checked'] as const;

export const VALIDATION_MESSAGE = {
  INVALID_CHECKLIST_STRUCTURE: 'CHECKLIST_IS_NOT_PROPERLY_STRUCTURED',
  INVALID_DOCUMENT_REQUIRED_STRUCTURE:
    'DOCUMENTS_REQUIRED_ARE_NOT_PROPERLY_STRUCTURED',
} as const;

const SCHEMA = {
  ROOT: {
    keys: ROOT_KEYS,
    children: [{ key: 'checkList', type: 'TYPE_GROUP' }],
  },
  TYPE_GROUP: {
    keys: TYPE_GROUP_KEYS,
    children: [{ key: 'documentGroups', type: 'GROUP' }],
  },
  GROUP: {
    keys: GROUP_KEYS,
    children: [{ key: 'documents', type: 'ITEM' }],
  },
  ITEM: {
    keys: ITEM_KEYS,
    children: [{ key: 'options', type: 'OPTION' }],
  },
  OPTION: {
    keys: OPTION_KEYS,
    children: [],
  },
} as const;

type Children = {
  key: string;
  type: keyof typeof SCHEMA;
};

export function IsValidCheckList(
  options?: { allowCheckListOnly?: boolean },
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'IsValidCheckList',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: TypeGroupDto[] | CheckListDto): boolean {
          if (!value) {
            return true;
          }

          try {
            if (options?.allowCheckListOnly) {
              validateCheckListOnly(value as TypeGroupDto[]);
            } else {
              validateCheckList(value as CheckListDto);
            }
            return true;
          } catch {
            return false;
          }
        },
        defaultMessage(): string {
          return options?.allowCheckListOnly
            ? VALIDATION_MESSAGE.INVALID_CHECKLIST_STRUCTURE
            : VALIDATION_MESSAGE.INVALID_DOCUMENT_REQUIRED_STRUCTURE;
        },
      },
    });
  };
}

function validateTypeGroup(typeGroup: TypeGroupDto) {
  validateNode(typeGroup, 'TYPE_GROUP');
}

function validateCheckListOnly(data: TypeGroupDto[]): void {
  data.forEach((typeGroup) => validateTypeGroup(typeGroup));
}

function validateExactKeys<T>(obj: T, allowed: readonly (keyof T)[]): void {
  const keys = Object.keys(obj) as (keyof T)[];
  const invalid = keys.filter((k) => !allowed.includes(k));

  if (invalid.length > 0) {
    throw new Error(`Invalid keys: ${invalid.join(', ')}`);
  }
}

function validateNode<T>(obj: T, schemaType: keyof typeof SCHEMA): void {
  const schema = SCHEMA[schemaType];

  validateExactKeys(obj, schema.keys as unknown as readonly (keyof T)[]);

  schema.children.forEach((child: Children) => {
    const childValue = obj[child.key];

    if (Array.isArray(childValue)) {
      childValue.forEach((item) => validateNode(item, child.type));
    } else if (childValue && typeof childValue === 'object') {
      validateNode(childValue, child.type);
    }
  });
}

function validateCheckList(data: CheckListDto): void {
  validateNode(data, 'ROOT');
}
