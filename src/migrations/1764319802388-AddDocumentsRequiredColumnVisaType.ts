import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddDocumentsRequiredColumnVisaType1764319802388
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'visa_type',
      new TableColumn({
        name: 'documents_required',
        type: 'jsonb',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('visa_type', 'documents_required');
  }
}
