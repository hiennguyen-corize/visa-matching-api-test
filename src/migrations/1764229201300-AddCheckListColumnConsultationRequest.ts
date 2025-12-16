import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddCheckListColumnConsultationRequest1764229201300
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'consultation_request',
      new TableColumn({
        name: 'check_list',
        type: 'jsonb',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('consultation_request', 'check_list');
  }
}
