import { MigrationInterface, QueryRunner } from 'typeorm';

export class VisaApplicationProgressTable1753861871358
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.visa_application_progress_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.visa_application_progress (
        id integer NOT NULL DEFAULT nextval('public.visa_application_progress_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        progress jsonb,
        visa_application_id integer,
        CONSTRAINT "PK_53335a818be63b2b4ff0ebca5c7" PRIMARY KEY (id),
        CONSTRAINT "FK_9be05d9debbc8129cfa9e69d377" FOREIGN KEY (visa_application_id)
          REFERENCES public.visa_application(id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.visa_application_progress_id_seq OWNED BY public.visa_application_progress.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.visa_application_progress;`);
  }
}
