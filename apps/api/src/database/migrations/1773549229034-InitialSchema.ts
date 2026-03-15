import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1773549229034 implements MigrationInterface {
    name = 'InitialSchema1773549229034'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "app_settings" ("id" SERIAL NOT NULL, "key" character varying(100) NOT NULL, "value" text NOT NULL, "description" character varying(255), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_975c2db59c65c05fd9c6b63a2ab" UNIQUE ("key"), CONSTRAINT "PK_4800b266ba790931744b3e53a74" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "airports" ("id" SERIAL NOT NULL, "iata_code" character varying(3) NOT NULL, "name" character varying(255) NOT NULL, "city" character varying(100) NOT NULL, "country" character varying(100) NOT NULL, "is_international" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_43224ff10f4d81b8b3b6e2fa238" UNIQUE ("iata_code"), CONSTRAINT "PK_507127316cedb7ec7447d0cb3d7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."alert_schedules_direction_enum" AS ENUM('outbound', 'return')`);
        await queryRunner.query(`CREATE TABLE "alert_schedules" ("id" SERIAL NOT NULL, "alert_id" integer NOT NULL, "direction" "public"."alert_schedules_direction_enum" NOT NULL, "day_of_week" integer NOT NULL, "time_start" TIME NOT NULL, "time_end" TIME NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_ab1b12d479609c0b57d505132b3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "destination_groups" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "description" character varying(255), "icon" character varying(50), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_7732c8f1dcdda0f5261d15f2052" UNIQUE ("name"), CONSTRAINT "PK_8a69da745c449a2eb89eda2ba06" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "alert_destinations" ("id" SERIAL NOT NULL, "alert_id" integer, "airport_id" integer, "group_id" integer, CONSTRAINT "PK_cbff39f61df70c13aa235040176" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "alerts" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "price_limit" numeric(10,2) NOT NULL, "max_stops" integer NOT NULL DEFAULT '1', "search_months_ahead" integer NOT NULL DEFAULT '2', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_60f895662df096bfcdfab7f4b96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "prices" ("id" SERIAL NOT NULL, "flight_id" integer NOT NULL, "price" numeric(10,2) NOT NULL, "currency" character varying(3) NOT NULL DEFAULT 'BRL', "source" character varying(50) NOT NULL, "agency" character varying(100), "booking_url" text, "scraped_at" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2e40b9e4e631a53cd514d82ccd2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."flights_direction_enum" AS ENUM('outbound', 'return')`);
        await queryRunner.query(`CREATE TABLE "flights" ("id" SERIAL NOT NULL, "alert_id" integer NOT NULL, "origin_iata" character varying(3) NOT NULL, "destination_iata" character varying(3) NOT NULL, "departure_date" date NOT NULL, "departure_time" TIME NOT NULL, "arrival_time" TIME NOT NULL, "airline" character varying(100), "stops" integer NOT NULL DEFAULT '0', "direction" "public"."flights_direction_enum" NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c614ef3382fdd70b6d6c2c8d8dd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."scraping_logs_status_enum" AS ENUM('success', 'error', 'captcha', 'blocked')`);
        await queryRunner.query(`CREATE TABLE "scraping_logs" ("id" SERIAL NOT NULL, "alert_id" integer, "source" character varying(50) NOT NULL, "status" "public"."scraping_logs_status_enum" NOT NULL, "message" text, "duration_ms" integer NOT NULL DEFAULT '0', "flights_found" integer NOT NULL DEFAULT '0', "executed_at" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_95c0f9df52096ddb8ede20bbdd5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "destination_group_airports" ("group_id" integer NOT NULL, "airport_id" integer NOT NULL, CONSTRAINT "PK_104d90344010b737d11b8bcba73" PRIMARY KEY ("group_id", "airport_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f3cfd4b03ccd0a07dbc7287868" ON "destination_group_airports" ("group_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_6174ecd24304834526ec5cd8c3" ON "destination_group_airports" ("airport_id") `);
        await queryRunner.query(`CREATE TABLE "alert_origins" ("alert_id" integer NOT NULL, "airport_id" integer NOT NULL, CONSTRAINT "PK_5bb1d21c5c785ed98954d9d893c" PRIMARY KEY ("alert_id", "airport_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c8b6bb0a9ae7bb23f4c02011b4" ON "alert_origins" ("alert_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_aae606e61d170940364a9ee5f7" ON "alert_origins" ("airport_id") `);
        await queryRunner.query(`ALTER TABLE "alert_schedules" ADD CONSTRAINT "FK_45401d214d463363e5aad3507a5" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" ADD CONSTRAINT "FK_0553761aaf99fe25bc15be7af04" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" ADD CONSTRAINT "FK_c98c437ee63119b631c6ec406c2" FOREIGN KEY ("airport_id") REFERENCES "airports"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" ADD CONSTRAINT "FK_414708684f30a4d8fe1ebb383a1" FOREIGN KEY ("group_id") REFERENCES "destination_groups"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "prices" ADD CONSTRAINT "FK_3fddedaf1964dd22e3463f1c0ec" FOREIGN KEY ("flight_id") REFERENCES "flights"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "flights" ADD CONSTRAINT "FK_e30f24d0c92086e2cc88b30948e" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scraping_logs" ADD CONSTRAINT "FK_0bab69cd71d858926880b9492bc" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "destination_group_airports" ADD CONSTRAINT "FK_f3cfd4b03ccd0a07dbc72878682" FOREIGN KEY ("group_id") REFERENCES "destination_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "destination_group_airports" ADD CONSTRAINT "FK_6174ecd24304834526ec5cd8c36" FOREIGN KEY ("airport_id") REFERENCES "airports"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "alert_origins" ADD CONSTRAINT "FK_c8b6bb0a9ae7bb23f4c02011b41" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "alert_origins" ADD CONSTRAINT "FK_aae606e61d170940364a9ee5f79" FOREIGN KEY ("airport_id") REFERENCES "airports"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "alert_origins" DROP CONSTRAINT "FK_aae606e61d170940364a9ee5f79"`);
        await queryRunner.query(`ALTER TABLE "alert_origins" DROP CONSTRAINT "FK_c8b6bb0a9ae7bb23f4c02011b41"`);
        await queryRunner.query(`ALTER TABLE "destination_group_airports" DROP CONSTRAINT "FK_6174ecd24304834526ec5cd8c36"`);
        await queryRunner.query(`ALTER TABLE "destination_group_airports" DROP CONSTRAINT "FK_f3cfd4b03ccd0a07dbc72878682"`);
        await queryRunner.query(`ALTER TABLE "scraping_logs" DROP CONSTRAINT "FK_0bab69cd71d858926880b9492bc"`);
        await queryRunner.query(`ALTER TABLE "flights" DROP CONSTRAINT "FK_e30f24d0c92086e2cc88b30948e"`);
        await queryRunner.query(`ALTER TABLE "prices" DROP CONSTRAINT "FK_3fddedaf1964dd22e3463f1c0ec"`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" DROP CONSTRAINT "FK_414708684f30a4d8fe1ebb383a1"`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" DROP CONSTRAINT "FK_c98c437ee63119b631c6ec406c2"`);
        await queryRunner.query(`ALTER TABLE "alert_destinations" DROP CONSTRAINT "FK_0553761aaf99fe25bc15be7af04"`);
        await queryRunner.query(`ALTER TABLE "alert_schedules" DROP CONSTRAINT "FK_45401d214d463363e5aad3507a5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_aae606e61d170940364a9ee5f7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c8b6bb0a9ae7bb23f4c02011b4"`);
        await queryRunner.query(`DROP TABLE "alert_origins"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6174ecd24304834526ec5cd8c3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f3cfd4b03ccd0a07dbc7287868"`);
        await queryRunner.query(`DROP TABLE "destination_group_airports"`);
        await queryRunner.query(`DROP TABLE "scraping_logs"`);
        await queryRunner.query(`DROP TYPE "public"."scraping_logs_status_enum"`);
        await queryRunner.query(`DROP TABLE "flights"`);
        await queryRunner.query(`DROP TYPE "public"."flights_direction_enum"`);
        await queryRunner.query(`DROP TABLE "prices"`);
        await queryRunner.query(`DROP TABLE "alerts"`);
        await queryRunner.query(`DROP TABLE "alert_destinations"`);
        await queryRunner.query(`DROP TABLE "destination_groups"`);
        await queryRunner.query(`DROP TABLE "alert_schedules"`);
        await queryRunner.query(`DROP TYPE "public"."alert_schedules_direction_enum"`);
        await queryRunner.query(`DROP TABLE "airports"`);
        await queryRunner.query(`DROP TABLE "app_settings"`);
    }

}
