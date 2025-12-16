import { MigrationInterface, QueryRunner } from 'typeorm';

export class VisaTypeTable1753861249364 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.visa_type_id_seq
        AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
    `);

    await queryRunner.query(`
      CREATE TABLE public.visa_type (
        id integer NOT NULL DEFAULT nextval('public.visa_type_id_seq'::regclass),
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL,
        deleted_at timestamp,
        name varchar(255),
        type varchar DEFAULT 'SHORT_TERM' NOT NULL,
        translations jsonb NOT NULL,
        CONSTRAINT "PK_visa_type" PRIMARY KEY (id)
      );
    `);

    await queryRunner.query(`
      ALTER SEQUENCE public.visa_type_id_seq OWNED BY public.visa_type.id;
    `);

    // Data
    const visaTypes = [
      {
        id: 8,
        name: 'Spouse or Child of Permanent Resident',
        type: 'SHORT_TERM',
      },
      { id: 9, name: 'Designated Activities', type: 'LONG_TERM' },
      { id: 11, name: 'Visiting Relatives', type: 'LONG_TERM' },
      { id: 12, name: 'Long-term Resident', type: 'SHORT_TERM' },
      { id: 13, name: 'Dependent', type: 'SHORT_TERM' },
      {
        id: 14,
        name: 'Highly Skilled Professional Type 1',
        type: 'SHORT_TERM',
      },
      {
        id: 16,
        name: 'Highly Skilled Professional Type 2',
        type: 'SHORT_TERM',
      },
      { id: 10, name: 'Citizenship Support', type: 'SHORT_TERM' },
      { id: 1, name: 'Specified Skilled Worker', type: 'SHORT_TERM' },
      { id: 2, name: 'Temporary Visitor', type: 'LONG_TERM' },
      { id: 47, name: 'Permanent Resident', type: 'SHORT_TERM' },
      { id: 48, name: 'Study Abroad', type: 'SHORT_TERM' },
      { id: 4, name: 'Skilled Labor', type: 'LONG_TERM' },
      { id: 3, name: 'Care Worker', type: 'LONG_TERM' },
      { id: 5, name: 'Business Manager', type: 'LONG_TERM' },
      {
        id: 6,
        name: 'Spouse or Child of Japanese National',
        type: 'SHORT_TERM',
      },
      {
        id: 51,
        name: 'Engineer・Specialist in Humanities・International Services',
        type: 'LONG_TERM',
      },
    ];

    const defaultTranslations = {
      en: { name: '' },
      ja: { name: '' },
    };

    for (const v of visaTypes) {
      await queryRunner.query(
        `
        INSERT INTO public.visa_type (id, name, type, translations)
        VALUES ($1, $2, $3, $4)
        `,
        [v.id, v.name, v.type, defaultTranslations],
      );
    }

    await queryRunner.query(`
      SELECT setval('public.visa_type_id_seq', (SELECT MAX(id) FROM public.visa_type));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM public.visa_type;`);
    await queryRunner.query(`DROP TABLE public.visa_type;`);
  }
}
