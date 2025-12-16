import { MigrationInterface, QueryRunner } from 'typeorm';

export class ServiceTable1753861441618 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.service_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.service (
        id integer NOT NULL DEFAULT nextval('public.service_id_seq'::regclass),
        name character varying(255) NOT NULL,
        requirement jsonb,
        price numeric(10,2) DEFAULT '0'::numeric NOT NULL,
        is_public boolean DEFAULT false NOT NULL,
        processing character varying(255) NOT NULL,
        prefecture_id integer NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        agency_id integer,
        visa_type_id integer NOT NULL,
        deleted_at timestamp without time zone,
        description text,
        thumbnail_id integer,
        CONSTRAINT "PK_85a21558c006647cd76fdce044b" PRIMARY KEY (id),
        CONSTRAINT "FK_02d958e9ddd8d47a603aaaa974e" FOREIGN KEY (agency_id)
          REFERENCES public.agency(id) ON DELETE CASCADE,
        CONSTRAINT "FK_90e8176ae64bf85f2ca99d2e94a" FOREIGN KEY (visa_type_id)
          REFERENCES public.visa_type(id) ON DELETE CASCADE,
        CONSTRAINT "FK_ed75c64cb979774dcf5ccb847a3" FOREIGN KEY (thumbnail_id) 
          REFERENCES public.file(id) ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.service_id_seq OWNED BY public.service.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.service;`);
  }
}
