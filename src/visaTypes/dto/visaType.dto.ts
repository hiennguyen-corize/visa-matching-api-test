import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsString, ValidateNested } from 'class-validator';

export class OptionDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  checked: boolean;
}

export class DocumentItemDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ default: false })
  @IsBoolean()
  checked: boolean;

  @ApiProperty({ type: [OptionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OptionDto)
  options: OptionDto[];
}

export class DocumentGroupDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ type: [DocumentItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentItemDto)
  documents: DocumentItemDto[];
}

export class TypeGroupDto {
  @ApiProperty()
  @IsString()
  typeGroup: string;

  @ApiProperty({ type: [DocumentGroupDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentGroupDto)
  documentGroups: DocumentGroupDto[];
}

export class CheckListDto {
  @ApiProperty({ type: [TypeGroupDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TypeGroupDto)
  checkList: TypeGroupDto[];
}

export const CheckListExample = [
  {
    typeGroup: 'work routes',
    documentGroups: [
      {
        name: 'Applicants',
        documents: [
          {
            name: 'Passport',
            checked: false,
            options: [
              { id: '1764061983715', name: 'Test 1', checked: false },
              { id: '1764061994038', name: 'Test 2', checked: false },
              { id: '1764061995943', name: 'Test 3', checked: false },
            ],
          },
          {
            name: 'ID card',
            checked: false,
            options: [],
          },
        ],
      },
      {
        name: 'Optional',
        documents: [
          { name: 'Test 1', checked: false, options: [] },
          { name: 'Test 2', checked: false, options: [] },
          {
            name: 'Test 3',
            checked: false,
            options: [
              { id: '1764062009359', name: 'Test 1', checked: false },
              { id: '1764062015227', name: 'Test 2', checked: false },
              { id: '1764062015795', name: 'Test 3', checked: false },
            ],
          },
        ],
      },
    ],
  },
];
