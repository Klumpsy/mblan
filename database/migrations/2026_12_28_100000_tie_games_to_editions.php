<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Every edition has its own game. Results used to land in whichever edition was
 * active, so an old game could write into a new edition. The game now names its
 * edition, and runs played after an edition closed get their own table so the
 * original ranking never changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('editions', function (Blueprint $table) {
            $table->string('game', 20)->nullable()->after('tagline');
        });

        Schema::create('game_replays', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('edition_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('catches')->nullable();
            $table->unsignedInteger('score')->nullable();
            $table->unsignedInteger('time_ms')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'edition_id']);
        });

        DB::table('editions')->where('slug', 'mblan26')->update(['game' => 'maze']);
        DB::table('editions')->where('slug', 'mblan27')->update(['game' => 'space']);
    }

    public function down(): void
    {
        Schema::dropIfExists('game_replays');
        Schema::table('editions', fn (Blueprint $table) => $table->dropColumn('game'));
    }
};
