<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Tabla `auth_attempts` (cuenta-y-perfil): las mismas sentencias idempotentes que
 * db/schema.sql, en el mismo orden (SchemaParityTest y AdoptionTest lo comprueban).
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
            create table if not exists auth_attempts (
              id         bigserial   primary key,
              kind       text        not null,
              email      text        not null,
              ip_hash    text        not null,
              ok         boolean     not null,
              created_at timestamptz not null default now()
            )
            SQL);
        DB::statement('create index if not exists auth_attempts_email_idx on auth_attempts (email, created_at desc)');
        DB::statement('create index if not exists auth_attempts_ip_idx on auth_attempts (ip_hash, created_at desc)');
    }

    public function down(): void
    {
        // Vacío a propósito: nunca se borra una tabla que puede tener datos de producción.
    }
};
