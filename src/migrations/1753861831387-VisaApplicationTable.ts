import { MigrationInterface, QueryRunner } from 'typeorm';

export class VisaApplicationTable1753861831387 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.visa_application_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.visa_application (
        id integer NOT NULL DEFAULT nextval('public.visa_application_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        info_application jsonb,
        status public.visa_application_status_enum DEFAULT 'PENDING'::public.visa_application_status_enum NOT NULL,
        user_id integer,
        consultation_request_id integer,
        service_ids integer[],
        info_application_comment jsonb,
        CONSTRAINT "PK_35399cc2e1eacd97409c33c4ef1" PRIMARY KEY (id),
        CONSTRAINT "REL_747595d16562fd41badff8b133" UNIQUE (consultation_request_id),
        CONSTRAINT "FK_18414ce873b58dcc1d077c57a14" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE,
        CONSTRAINT "FK_747595d16562fd41badff8b1332" FOREIGN KEY (consultation_request_id)
          REFERENCES public.consultation_request(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.visa_application_id_seq OWNED BY public.visa_application.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.visa_application;`);
  }
}
