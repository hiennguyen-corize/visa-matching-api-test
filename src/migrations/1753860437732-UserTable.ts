import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserTable1753860437732 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.user_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public."user" (
        id integer NOT NULL DEFAULT nextval('public.user_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        email character varying(255),
        password character varying(255),
        user_name character varying(255),
        full_name character varying(255),
        phone_number character varying(255),
        role character varying DEFAULT 'USER'::character varying NOT NULL,
        avatar text,
        is_active boolean DEFAULT false NOT NULL,
        is_business boolean DEFAULT false NOT NULL,
        agreed_terms boolean DEFAULT false NOT NULL,
        "socialAccountId" integer,
        CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY (id),
        CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE (email),
        CONSTRAINT "UQ_01eea41349b6c9275aec646eee0" UNIQUE (phone_number),
        CONSTRAINT "REL_1190168fedabf6367ef33d6de1" UNIQUE ("socialAccountId"),
        CONSTRAINT "FK_1190168fedabf6367ef33d6de16" FOREIGN KEY ("socialAccountId")
          REFERENCES public.social_account(id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.user_id_seq OWNED BY public."user".id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public."user";`);
  }
}
