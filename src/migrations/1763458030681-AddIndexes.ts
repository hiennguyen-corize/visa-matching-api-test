import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIndexes1763458030681 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_65e29b09a064487efd3e96c468" ON public."user" USING btree (full_name);`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7806a14d42c3244064b4a1706c" ON public.service USING btree (name);`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8d766fc1d4d2e72ecd5f6567a0" ON public.region USING btree (name);`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3d351161f337a740c62a70e262" ON public.prefecture USING btree (name);`,
    );
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_3d351161f337a740c62a70e262";`);
    await queryRunner.query(`DROP INDEX "IDX_8d766fc1d4d2e72ecd5f6567a0";`);
    await queryRunner.query(`DROP INDEX "IDX_7806a14d42c3244064b4a1706c";`);
    await queryRunner.query(`DROP INDEX "IDX_65e29b09a064487efd3e96c468";`);
  }
}
