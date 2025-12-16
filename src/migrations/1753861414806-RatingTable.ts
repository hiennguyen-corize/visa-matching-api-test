import { MigrationInterface, QueryRunner } from 'typeorm';

export class RatingTable1753861414806 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.rating_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.rating (
        id integer NOT NULL DEFAULT nextval('public.rating_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        star double precision NOT NULL,
        comment text,
        agency_id integer,
        user_id integer,
        consultation_request_id integer,
        is_public boolean DEFAULT false NOT NULL,
        reply jsonb,
        CONSTRAINT "CHK_6b282fc644ca3340744073bc5d" CHECK (((star >= (1)::double precision) AND (star <= (5)::double precision))),
        CONSTRAINT "PK_ecda8ad32645327e4765b43649e" PRIMARY KEY (id),
        CONSTRAINT "REL_8ab3f7fb7015e13d0d972184b7" UNIQUE (consultation_request_id),
        CONSTRAINT "FK_1ef46dbe22875b739db38b61c1b" FOREIGN KEY (agency_id)
          REFERENCES public.agency(id),
        CONSTRAINT "FK_17618c8d69b7e2e287bf9f8fbb3" FOREIGN KEY (user_id)
          REFERENCES public."user"(id),
        CONSTRAINT "FK_8ab3f7fb7015e13d0d972184b7b" FOREIGN KEY (consultation_request_id)
          REFERENCES public.consultation_request(id)
      );
    `);
    await queryRunner.query(`
      ALTER TABLE ONLY public.rating
        ADD CONSTRAINT "UQ_8ab3f7fb7015e13d0d972184b7b" UNIQUE (consultation_request_id);
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.rating_id_seq OWNED BY public.rating.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ONLY public.rating DROP CONSTRAINT "UQ_8ab3f7fb7015e13d0d972184b7b";
    `);
    await queryRunner.query(`DROP TABLE public.rating;`);
  }
}
