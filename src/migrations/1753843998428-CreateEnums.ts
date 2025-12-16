import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEnums1753843998428 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "complaint_status_enum" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "consultation_service_status_enum" AS ENUM ('PENDING', 'CANCELLED', 'ACCEPTED', 'REJECTED', 'PROCESSING', 'COMPLETED', 'FINISHED', 'REVIEWED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "payment_service_status_enum" AS ENUM ('PENDING', 'COMPLETED', 'HOLD', 'FAILED', 'CANCEL', 'REJECTED')`,
    );

    await queryRunner.query(
      `CREATE TYPE "visa_application_status_enum" AS ENUM ('PENDING', 'READY', 'ADMINISTRATIVE_PROCESSING', 'ISSUED', 'REFUSED', 'ADDITIONAL_DOCUMENTS_REQUIRED', 'UPDATED')`,
    );
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TYPE IF EXISTS "payment_service_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "consultation_service_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE IF EXISTS "complaint_status_enum"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "visa_application_status_enum"`,
    );
  }
}
