import { MigrationInterface, QueryRunner } from 'typeorm';

export class FavoriteAgencyTable1753860614244 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.favorite_agency_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.favorite_agency (
        id integer NOT NULL DEFAULT nextval('public.favorite_agency_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        "favoriteAgencyIds" integer[] DEFAULT '{}'::integer[] NOT NULL,
        "userId" integer,
        CONSTRAINT "PK_ce93b6ffac5035047e552136972" PRIMARY KEY (id),
        CONSTRAINT "REL_8df70b96cad33bc60d250dc6c5" UNIQUE ("userId"),
        CONSTRAINT "FK_8df70b96cad33bc60d250dc6c56" FOREIGN KEY ("userId")
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.favorite_agency_id_seq OWNED BY public.favorite_agency.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.favorite_agency;`);
  }
}
