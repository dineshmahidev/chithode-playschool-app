<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Who paid and how — needed for daily cash/GPay reconciliation (client feedback XII).
     */
    public function up(): void
    {
        Schema::table('fees', function (Blueprint $table) {
            $table->string('payer_name')->nullable()->after('status');
            $table->string('payment_mode')->nullable()->after('payer_name');
        });
    }

    public function down(): void
    {
        Schema::table('fees', function (Blueprint $table) {
            $table->dropColumn(['payer_name', 'payment_mode']);
        });
    }
};
