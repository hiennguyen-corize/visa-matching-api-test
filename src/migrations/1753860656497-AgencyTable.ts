import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyTable1753860656497 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.agency_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.agency (
        id integer NOT NULL DEFAULT nextval('public.agency_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        company text,
        "businessNumber" character varying(255),
        address text,
        "bankAccountInfo" text,
        language text[],
        info_detail jsonb,
        description text,
        user_id integer,
        is_verified boolean DEFAULT false NOT NULL,
        CONSTRAINT "PK_ab1244724d1c216e9720635a2e5" PRIMARY KEY (id),
        CONSTRAINT "REL_4541d8c21d9ab9792eee96676e" UNIQUE (user_id),
        CONSTRAINT "FK_4541d8c21d9ab9792eee96676ef" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.agency_id_seq OWNED BY public.agency.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.agency;`);
  }
}
