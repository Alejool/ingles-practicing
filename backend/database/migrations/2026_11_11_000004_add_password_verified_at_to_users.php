<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * `users.password_verified_at` (cuenta-y-perfil, plan C-14): la misma sentencia
 * idempotente que db/schema.sql. Aditiva: las filas existentes quedan con null.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('alter table users add column if not exists password_verified_at timestamptz');
    }

    public function down(): void
    {
        // Vacío a propósito: nunca se borra una columna que puede tener datos de producción.
    }
};
