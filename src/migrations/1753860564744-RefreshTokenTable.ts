import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefreshTokenTable1753860564744 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.refresh_token_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.refresh_token (
        id integer NOT NULL DEFAULT nextval('public.refresh_token_id_seq'::regclass),
        token character varying NOT NULL,
        expires_at timestamp without time zone NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        user_id integer,
        CONSTRAINT "PK_b575dd3c21fb0831013c909e7fe" PRIMARY KEY (id),
        CONSTRAINT "UQ_c31d0a2f38e6e99110df62ab0af" UNIQUE (token),
        CONSTRAINT "REL_6bbe63d2fe75e7f0ba1710351d" UNIQUE (user_id),
        CONSTRAINT "FK_6bbe63d2fe75e7f0ba1710351d4" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.refresh_token_id_seq OWNED BY public.refresh_token.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.refresh_token;`);
  }
}
