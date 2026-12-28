<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('approved_at')->nullable()->after('email_verified_at')->index();
        });

        // Everyone who could already get in stays in. Accounts that never
        // confirmed their e-mail never had access, so those wait for approval.
        DB::table('users')->whereNotNull('email_verified_at')->update(['approved_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['approved_at']);
            $table->dropColumn('approved_at');
        });
    }
};
