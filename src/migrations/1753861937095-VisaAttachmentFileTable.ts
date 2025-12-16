import { MigrationInterface, QueryRunner } from 'typeorm';

export class VisaAttachmentFileTable1753861937095
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.visa_attachment_file_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.visa_attachment_file (
        id integer NOT NULL DEFAULT nextval('public.visa_attachment_file_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        file_id integer,
        visa_application_id integer,
        type character varying DEFAULT 'USER'::character varying NOT NULL,
        CONSTRAINT "PK_b7f46a941dde43c858c26c244f3" PRIMARY KEY (id),
        CONSTRAINT "REL_c7bcae3314f22ed264b8b2d284" UNIQUE (file_id),
        CONSTRAINT "FK_b7494f60fc2702afa24d9ffec3d" FOREIGN KEY (visa_application_id)
          REFERENCES public.visa_application(id) ON DELETE CASCADE,
        CONSTRAINT "FK_c7bcae3314f22ed264b8b2d2841" FOREIGN KEY (file_id)
          REFERENCES public.file(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.visa_attachment_file_id_seq OWNED BY public.visa_attachment_file.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.visa_attachment_file;`);
  }
}
