<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Tabla `profiles` (cuenta-y-perfil), 1:1 con `users`: la misma sentencia idempotente
 * que db/schema.sql (SchemaParityTest y AdoptionTest lo comprueban).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
            create table if not exists profiles (
              user_id         uuid        primary key references users(id) on delete cascade,
              display_name    text        not null,
              goal            text        not null,
              exam_date       date,
              target_level    text        not null,
              minutes_per_day integer     not null,
              days_per_week   integer     not null,
              created_at      timestamptz not null default now(),
              updated_at      timestamptz not null default now()
            )
            SQL);
    }

    public function down(): void
    {
        // Vacío a propósito: nunca se borra una tabla que puede tener datos de producción.
    }
};
