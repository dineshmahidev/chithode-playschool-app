<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Guardian details are optional; the name already lives in parent_name and
     * the phone in guardian_phone. This adds the relationship (e.g. Uncle, Aunt).
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('guardian_relation')->nullable()->after('parent_name');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('guardian_relation');
        });
    }
};
