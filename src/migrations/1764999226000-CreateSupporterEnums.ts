import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSupporterEnums1764999226000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "supporter_status_enum" AS ENUM ('ACTIVE', 'LOCKED', 'PENDING_PAYMENT')`,
    );
    await queryRunner.query(
      `CREATE TYPE "supporter_payment_status_enum" AS ENUM ('PENDING', 'HOLD', 'COMPLETED', 'OVERDUE', 'FAILED', 'CANCELLED')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TYPE IF EXISTS "supporter_payment_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE IF EXISTS "supporter_status_enum"`);
  }
}
