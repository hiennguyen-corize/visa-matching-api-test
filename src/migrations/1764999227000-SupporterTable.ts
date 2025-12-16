import { MigrationInterface, QueryRunner } from 'typeorm';

export class SupporterTable1764999227000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.supporter_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.supporter (
        id integer NOT NULL DEFAULT nextval('public.supporter_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        user_id integer NOT NULL,
        agency_id integer,
        company text,
        address text,
        info_detail jsonb,
        status public.supporter_status_enum DEFAULT 'ACTIVE'::public.supporter_status_enum NOT NULL,
        active_date jsonb,
        CONSTRAINT "PK_b4ea149cf1b7423bc33bbb0a74a" PRIMARY KEY (id),
        CONSTRAINT "REL_ef0f0b5b92a1a60067c3d959fb" UNIQUE (user_id),
        CONSTRAINT "FK_ef0f0b5b92a1a60067c3d959fbb" FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE,
        CONSTRAINT "FK_fc20c4c974978a9a7a59b88d916" FOREIGN KEY (agency_id) REFERENCES public.agency(id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.supporter_id_seq OWNED BY public.supporter.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.supporter;`);
  }
}
