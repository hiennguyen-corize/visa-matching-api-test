import { MigrationInterface, QueryRunner } from 'typeorm';

export class FileTable1753860709165 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.file_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.file (
        id integer NOT NULL DEFAULT nextval('public.file_id_seq'::regclass),
        original_name character varying(255) NOT NULL,
        url character varying(255) NOT NULL,
        mime_type character varying(150),
        size bigint NOT NULL,
        is_public boolean DEFAULT true NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        CONSTRAINT "PK_36b46d232307066b3a2c9ea3a1d" PRIMARY KEY (id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.file_id_seq OWNED BY public.file.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.file;`);
  }
}
