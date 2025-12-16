import { MigrationInterface, QueryRunner } from 'typeorm';

export class RegionTable1753860328790 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.region_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);

    await queryRunner.query(`
      CREATE TABLE public.region (
        id integer NOT NULL DEFAULT nextval('public.region_id_seq'::regclass),
        name character varying(255) NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_5f48ffc3af96bc486f5f3f3a6da" PRIMARY KEY (id),
        CONSTRAINT "UQ_8d766fc1d4d2e72ecd5f6567a02" UNIQUE (name)
      );
    `);

    await queryRunner.query(`
      ALTER SEQUENCE public.region_id_seq OWNED BY public.region.id;
    `);

    await queryRunner.query(`
      INSERT INTO public.region (id, name)
      VALUES 
        (1, 'Hokkaido'),
        (2, 'Tohoku'),
        (3, 'Kanto'),
        (4, 'Chubu'),
        (5, 'Kinki'),
        (6, 'China'),
        (7, 'Shikoku'),
        (8, 'Kyushu'),
        (9, 'Okinawa');
    `);

    await queryRunner.query(`
      SELECT setval('public.region_id_seq', (SELECT MAX(id) FROM public.region));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM public.region;`);
    await queryRunner.query(`DROP TABLE public.region;`);
  }
}
