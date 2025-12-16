import { MigrationInterface, QueryRunner } from 'typeorm';

export class PrefectureTable1753860374984 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.prefecture_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);

    await queryRunner.query(`
      CREATE TABLE public.prefecture (
        id integer NOT NULL DEFAULT nextval('public.prefecture_id_seq'::regclass),
        name character varying(255) NOT NULL,
        region_id integer NOT NULL,
        CONSTRAINT "PK_3fce91cb7a6284afbd2de69011a" PRIMARY KEY (id),
        CONSTRAINT "UQ_3d351161f337a740c62a70e262f" UNIQUE (name)
      );
    `);

    await queryRunner.query(`
      ALTER SEQUENCE public.prefecture_id_seq OWNED BY public.prefecture.id;
    `);

    await queryRunner.query(`
      INSERT INTO public.prefecture (id, name, region_id) VALUES
        (1, 'Hokkaido', 1),

        (2, 'Aomori', 2), (3, 'Iwate', 2), (4, 'Miyagi', 2), (5, 'Akita', 2), (6, 'Yamagata', 2), (7, 'Fukushima', 2),

        (8, 'Ibaraki', 3), (9, 'Tochigi', 3), (10, 'Gunma', 3),
        (11, 'Saitama', 3), (12, 'Chiba', 3), (13, 'Tokyo', 3), (14, 'Kanagawa', 3),

        (15, 'Niigata', 4), (16, 'Toyama', 4), (17, 'Ishikawa', 4),
        (18, 'Fukui', 4), (19, 'Yamanashi', 4), (20, 'Nagano', 4),
        (21, 'Gifu', 4), (22, 'Shizuoka', 4), (23, 'Aichi', 4),

        (24, 'Mie', 5), (25, 'Shiga', 5), (26, 'Kyoto', 5),
        (27, 'Osaka', 5), (28, 'Hyogo', 5), (29, 'Nara', 5), (30, 'Wakayama', 5),

        (31, 'Tottori', 6), (32, 'Shimane', 6), (33, 'Okayama', 6),
        (34, 'Hiroshima', 6), (35, 'Yamaguchi', 6),

        (36, 'Tokushima', 7), (37, 'Kagawa', 7), (38, 'Ehime', 7), (39, 'Kochi', 7),

        (40, 'Fukuoka', 8), (41, 'Saga', 8), (42, 'Nagasaki', 8),
        (43, 'Kumamoto', 8), (44, 'Oita', 8), (45, 'Miyazaki', 8), (46, 'Kagoshima', 8),

        (47, 'Okinawa', 9)
      ;
    `);

    await queryRunner.query(`
      SELECT setval('public.prefecture_id_seq', (SELECT MAX(id) FROM public.prefecture));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM public.prefecture;`);
    await queryRunner.query(`DROP TABLE public.prefecture;`);
  }
}
